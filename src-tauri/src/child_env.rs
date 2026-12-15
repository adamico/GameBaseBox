//! Environment for every external program GBBox starts.
//!
//! When GBBox runs from an AppImage, the AppImage launcher points `PATH`,
//! `LD_LIBRARY_PATH`, `XDG_DATA_DIRS`, the GTK/GIO module variables and more into
//! the AppImage mount. System programs started with that environment load the
//! bundled (older) libraries and crash. [`plan`] works out which variables to
//! remove or rewrite so that launched programs see the user's own environment;
//! [`command`] and [`apply`] put that plan onto a process command.
//!
//! The AppImage launcher also changes into `$APPDIR/usr` before starting GBBox.
//! Programs that inherited that working directory would look up relative paths
//! in the read-only mount, and a viewer that outlives GBBox would keep the mount
//! busy and then sit in a directory that no longer exists. [`plan_current_dir`]
//! moves them back to the directory the user started GBBox from.

use std::ffi::OsStr;
use std::process::Command;

/// Builds a process command for an external program, with the inherited
/// environment cleaned of everything the AppImage launcher pointed into the
/// AppImage. Outside an AppImage the command inherits the environment unchanged.
/// Set per-tool variables on the returned command; they apply on top.
pub fn command(program: impl AsRef<OsStr>) -> Command {
    // The one place that builds a command from scratch; everything else uses this.
    #[allow(clippy::disallowed_methods)]
    let mut command = Command::new(program);
    apply(&mut command);
    command
}

/// Applies the cleaned environment to a command GBBox did not build with
/// [`command`].
pub fn apply(command: &mut Command) {
    let changes = changes();
    changes.log_for(command);
    changes.apply_to(command);
}

/// Plans the environment changes from the real process environment, for
/// callers that put the same changes onto several candidate commands.
pub fn changes() -> EnvChanges {
    // Variables that are not valid UTF-8 cannot be AppImage paths GBBox knows
    // about; they are inherited unchanged.
    let vars = std::env::vars_os()
        .filter_map(|(name, value)| Some((name.into_string().ok()?, value.into_string().ok()?)));
    let appdir = std::env::var("APPDIR").ok();
    let mut changes = plan(vars, appdir.as_deref());
    // GBBox's own process keeps OWD; only launched programs lose it.
    let cwd = std::env::current_dir().ok();
    let owd = std::env::var("OWD").ok();
    let home = std::env::var("HOME").ok();
    changes.current_dir = plan_current_dir(
        cwd.as_deref().and_then(std::path::Path::to_str),
        appdir.as_deref(),
        owd.as_deref(),
        home.as_deref(),
        |dir| std::path::Path::new(dir).is_dir(),
    );
    changes
}

/// Changes to make to the inherited environment of a launched program.
#[derive(Debug, Default, PartialEq, Eq)]
pub struct EnvChanges {
    /// Variables to remove.
    pub unset: Vec<String>,
    /// Variables to set to a new value.
    pub set: Vec<(String, String)>,
    /// Working directory for commands that do not choose their own.
    pub current_dir: Option<String>,
}

impl EnvChanges {
    /// Puts these changes onto a command's environment overrides.
    pub fn apply_to(&self, command: &mut Command) {
        for name in &self.unset {
            command.env_remove(name);
        }
        for (name, value) in &self.set {
            command.env(name, value);
        }
        if let Some(dir) = &self.current_dir {
            if command.get_current_dir().is_none() {
                command.current_dir(dir);
            }
        }
    }

    /// Prints the debug line for these changes on `command`, in debug mode and
    /// only when there is something to clean.
    pub fn log_for(&self, command: &Command) {
        if crate::is_debug_mode() && *self != EnvChanges::default() {
            let rewritten: Vec<&str> = self.set.iter().map(|(name, _)| name.as_str()).collect();
            println!(
                "[DEBUG] Cleaned AppImage environment for '{}': unset [{}], rewritten [{}], working directory {:?}",
                command.get_program().to_string_lossy(),
                self.unset.join(", "),
                rewritten.join(", "),
                self.current_dir
            );
        }
    }
}

/// Variables the AppImage runtime sets to describe itself.
const APPIMAGE_MARKERS: [&str; 4] = ["APPIMAGE", "APPDIR", "ARGV0", "OWD"];

/// Values the linuxdeploy GTK hook forces onto `GTK_THEME`.
const FORCED_GTK_THEMES: [&str; 2] = ["Adwaita:light", "Adwaita:dark"];

/// Plans the environment changes for a launched program, given the current
/// environment variables and the AppImage directory (`APPDIR`, absent when GBBox
/// is not running from an AppImage). Never reads the real process environment.
pub fn plan<I, K, V>(vars: I, appdir: Option<&str>) -> EnvChanges
where
    I: IntoIterator<Item = (K, V)>,
    K: Into<String>,
    V: Into<String>,
{
    let mut changes = EnvChanges::default();
    let Some(appdir) = appdir.filter(|appdir| !appdir.is_empty()) else {
        return changes;
    };
    // An `APPDIR` of `/` would make every absolute path count as inside the
    // AppImage; path entries are then left alone.
    let appdir = appdir.trim_end_matches('/');
    let inside_appdir = |entry: &str| inside(appdir, entry);
    for (name, value) in vars {
        let (name, value): (String, String) = (name.into(), value.into());
        let is_marker = APPIMAGE_MARKERS.contains(&name.as_str());
        let is_forced_theme = name == "GTK_THEME" && FORCED_GTK_THEMES.contains(&value.as_str());
        if is_marker || is_forced_theme {
            changes.unset.push(name);
            continue;
        }
        let entries: Vec<&str> = value.split(':').collect();
        if !entries.iter().any(|entry| inside_appdir(entry)) {
            continue;
        }
        let kept: Vec<&str> = entries
            .into_iter()
            .filter(|entry| !entry.is_empty() && !inside_appdir(entry))
            .collect();
        if kept.is_empty() {
            changes.unset.push(name);
        } else {
            changes.set.push((name, kept.join(":")));
        }
    }
    changes
}

/// Whether `path` is the (trailing-slash-trimmed) AppImage directory or inside
/// it. An empty `appdir` (an `APPDIR` of `/`) contains nothing.
fn inside(appdir: &str, path: &str) -> bool {
    !appdir.is_empty()
        && path
            .strip_prefix(appdir)
            .is_some_and(|rest| rest.is_empty() || rest.starts_with('/'))
}

/// Plans the working directory for launched programs, given GBBox's working
/// directory, the AppImage directory, the directory the AppImage was started
/// from (`OWD`), `HOME`, and a check for whether a directory exists. Returns
/// `None` when the working directory is not inside the AppImage. Otherwise the
/// first existing absolute directory outside the AppImage of `OWD` and `HOME`,
/// else `/`.
pub fn plan_current_dir(
    cwd: Option<&str>,
    appdir: Option<&str>,
    owd: Option<&str>,
    home: Option<&str>,
    is_dir: impl Fn(&str) -> bool,
) -> Option<String> {
    let appdir = appdir?.trim_end_matches('/');
    if !inside(appdir, cwd?) {
        return None;
    }
    let usable = |dir: &&str| dir.starts_with('/') && !inside(appdir, dir) && is_dir(dir);
    let chosen = [owd, home]
        .into_iter()
        .flatten()
        .find(usable)
        .unwrap_or("/");
    Some(chosen.to_string())
}

/// Test helpers for code that builds commands with the cleaned environment.
#[cfg(test)]
pub(crate) mod test_support {
    use std::collections::BTreeMap;
    use std::process::Command;

    /// The environment overrides set on a command: `None` means removed.
    pub(crate) fn env_overrides(command: &Command) -> BTreeMap<String, Option<String>> {
        command
            .get_envs()
            .map(|(name, value)| {
                (
                    name.to_string_lossy().into_owned(),
                    value.map(|value| value.to_string_lossy().into_owned()),
                )
            })
            .collect()
    }

    /// Builds an expected [`env_overrides`] map from string literals.
    pub(crate) fn overrides(entries: &[(&str, Option<&str>)]) -> BTreeMap<String, Option<String>> {
        entries
            .iter()
            .map(|(name, value)| (name.to_string(), value.map(str::to_string)))
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use super::test_support::{env_overrides, overrides};
    use super::*;
    use std::collections::BTreeMap;

    #[test]
    fn without_an_appimage_directory_nothing_changes() {
        let vars = [
            ("PATH", "/tmp/.mount_GBBoxAbCdEf/usr/bin/:/usr/bin"),
            ("APPIMAGE", "/home/user/Applications/GBBox.AppImage"),
            ("GTK_THEME", "Adwaita:dark"),
        ];
        assert_eq!(plan(vars, None), EnvChanges::default());
        assert_eq!(plan(vars, Some("")), EnvChanges::default());
    }

    #[test]
    fn a_root_appimage_directory_leaves_path_variables_alone() {
        let vars = [
            ("PATH", "/usr/bin:/bin"),
            ("XDG_DATA_DIRS", "/usr/local/share:/usr/share"),
            ("HOME", "/home/user"),
        ];
        for appdir in ["/", "//"] {
            assert_eq!(plan(vars, Some(appdir)), EnvChanges::default(), "{appdir}");
        }
        let changes = plan([("APPIMAGE", "/GBBox.AppImage")], Some("/"));
        assert_eq!(changes.unset, vec!["APPIMAGE"]);
    }

    const APPDIR: &str = "/tmp/.mount_GBBoxAbCdEf";

    #[test]
    fn path_lists_keep_only_the_users_entries_in_order() {
        let vars = [
            (
                "PATH",
                "/tmp/.mount_GBBoxAbCdEf/usr/bin/:/tmp/.mount_GBBoxAbCdEf/bin/:/home/user/bin:/usr/bin",
            ),
            (
                "XDG_DATA_DIRS",
                "/tmp/.mount_GBBoxAbCdEf/usr/share/:/usr/local/share:/tmp/.mount_GBBoxAbCdEf//usr/share:/usr/share",
            ),
        ];
        let changes = plan(vars, Some(APPDIR));
        assert_eq!(changes.unset, Vec::<String>::new());
        assert_eq!(
            changes.set,
            vec![
                ("PATH".to_string(), "/home/user/bin:/usr/bin".to_string()),
                (
                    "XDG_DATA_DIRS".to_string(),
                    "/usr/local/share:/usr/share".to_string()
                ),
            ]
        );
    }

    #[test]
    fn a_path_list_with_only_appimage_entries_and_a_trailing_empty_entry_is_unset() {
        let vars = [(
            "LD_LIBRARY_PATH",
            "/tmp/.mount_GBBoxAbCdEf/usr/lib/:/tmp/.mount_GBBoxAbCdEf/lib64/:",
        )];
        let changes = plan(vars, Some(APPDIR));
        assert_eq!(changes.unset, vec!["LD_LIBRARY_PATH".to_string()]);
        assert_eq!(changes.set, Vec::new());
    }

    #[test]
    fn single_path_variables_inside_the_appimage_are_unset() {
        let vars = [
            ("GTK_PATH", "/tmp/.mount_GBBoxAbCdEf//usr/lib/gtk-3.0"),
            (
                "GIO_MODULE_DIR",
                "/tmp/.mount_GBBoxAbCdEf//usr/lib/gio/modules",
            ),
            (
                "GDK_PIXBUF_MODULE_FILE",
                "/tmp/.mount_GBBoxAbCdEf//usr/lib/gdk-pixbuf-2.0/2.10.0/loaders.cache",
            ),
            ("PYTHONHOME", "/tmp/.mount_GBBoxAbCdEf/usr/"),
            ("GTK_DATA_PREFIX", "/tmp/.mount_GBBoxAbCdEf"),
        ];
        let changes = plan(vars, Some(APPDIR));
        assert_eq!(
            changes.unset,
            vec![
                "GTK_PATH",
                "GIO_MODULE_DIR",
                "GDK_PIXBUF_MODULE_FILE",
                "PYTHONHOME",
                "GTK_DATA_PREFIX"
            ]
        );
        assert_eq!(changes.set, Vec::new());
    }

    #[test]
    fn appimage_marker_variables_are_unset() {
        let vars = [
            ("APPIMAGE", "/home/user/Applications/GBBox.AppImage"),
            ("APPDIR", "/tmp/.mount_GBBoxAbCdEf"),
            ("ARGV0", "/home/user/Applications/GBBox.AppImage"),
            ("OWD", "/home/user"),
        ];
        let changes = plan(vars, Some(APPDIR));
        assert_eq!(changes.unset, vec!["APPIMAGE", "APPDIR", "ARGV0", "OWD"]);
        assert_eq!(changes.set, Vec::new());
    }

    #[test]
    fn gtk_theme_is_unset_only_when_forced_to_adwaita_by_the_appimage() {
        for forced in ["Adwaita:light", "Adwaita:dark"] {
            let changes = plan([("GTK_THEME", forced)], Some(APPDIR));
            assert_eq!(changes.unset, vec!["GTK_THEME"], "{forced}");
        }
        for kept in ["Adwaita", "Adwaita-dark", "Breeze:dark", "Arc-Dark"] {
            let changes = plan([("GTK_THEME", kept)], Some(APPDIR));
            assert_eq!(changes, EnvChanges::default(), "{kept}");
        }
    }

    #[test]
    fn unrelated_variables_are_untouched() {
        let vars = [
            ("HOME", "/home/user"),
            ("DISPLAY", ":0"),
            ("DBUS_SESSION_BUS_ADDRESS", "unix:path=/run/user/1000/bus"),
            ("DEBUGINFOD_URLS", "https://debuginfod.archlinux.org"),
            (
                "XCURSOR_PATH",
                "/home/user/.local/share/icons::/usr/share/icons",
            ),
            ("SIMILAR_PREFIX", "/tmp/.mount_GBBoxAbCdEfXYZ/usr/bin"),
        ];
        assert_eq!(plan(vars, Some(APPDIR)), EnvChanges::default());
    }

    fn parse_env_file(text: &str) -> BTreeMap<String, String> {
        text.lines()
            .filter(|line| !line.is_empty() && !line.starts_with('#'))
            .map(|line| {
                let (name, value) = line.split_once('=').expect("NAME=value line");
                (name.to_string(), value.to_string())
            })
            .collect()
    }

    fn applied(mut env: BTreeMap<String, String>, changes: EnvChanges) -> BTreeMap<String, String> {
        for name in changes.unset {
            env.remove(&name);
        }
        env.extend(changes.set);
        env
    }

    #[test]
    fn a_real_gbbox_appimage_environment_is_cleaned_back_to_the_users_environment() {
        let child = parse_env_file(include_str!(
            "../test-fixtures/appimage-env/gbbox-0.7.3-child.env"
        ));
        let mut expected = parse_env_file(include_str!(
            "../test-fixtures/appimage-env/pre-appimage.env"
        ));
        // Unavoidable losses: the GTK hook adds a plain /usr/share in front of the
        // user's XDG_DATA_DIRS, and AppRun.wrapped sets PYTHONDONTWRITEBYTECODE.
        // Neither points into the AppImage, and the originals were not saved.
        let xdg = expected["XDG_DATA_DIRS"].clone();
        expected.insert("XDG_DATA_DIRS".into(), format!("/usr/share:{xdg}"));
        expected.insert("PYTHONDONTWRITEBYTECODE".into(), "1".into());

        let appdir = child["APPDIR"].clone();
        let changes = plan(child.clone(), Some(&appdir));
        assert_eq!(applied(child, changes), expected);
    }

    #[test]
    fn a_command_gets_the_planned_changes_and_per_tool_variables_set_afterwards_still_apply() {
        let vars = [
            ("PATH", "/tmp/.mount_GBBoxAbCdEf/usr/bin/:/usr/bin"),
            ("LD_LIBRARY_PATH", "/tmp/.mount_GBBoxAbCdEf/usr/lib/:"),
            ("LC_ALL", "C"),
        ];
        // A bare command, so only the planned changes are on it.
        #[allow(clippy::disallowed_methods)]
        let mut command = Command::new("mdb-tables");
        plan(vars, Some(APPDIR)).apply_to(&mut command);
        command.env("MDBICONV", "UTF-8").env("LC_ALL", "C.UTF-8");

        let expected = overrides(&[
            ("PATH", Some("/usr/bin")),
            ("LD_LIBRARY_PATH", None),
            ("MDBICONV", Some("UTF-8")),
            ("LC_ALL", Some("C.UTF-8")),
        ]);
        assert_eq!(env_overrides(&command), expected);
    }

    /// Plans the working directory with every candidate directory existing.
    fn working_dir(
        cwd: Option<&str>,
        appdir: Option<&str>,
        owd: Option<&str>,
        home: Option<&str>,
    ) -> Option<String> {
        plan_current_dir(cwd, appdir, owd, home, |_| true)
    }

    #[test]
    fn a_working_directory_inside_the_appimage_moves_to_the_original_one() {
        // AppRun.wrapped changes into $APPDIR/usr before starting GBBox.
        for cwd in [
            "/tmp/.mount_GBBoxAbCdEf/usr",
            "/tmp/.mount_GBBoxAbCdEf",
            "/tmp/.mount_GBBoxAbCdEf/",
        ] {
            assert_eq!(
                working_dir(
                    Some(cwd),
                    Some(APPDIR),
                    Some("/home/user/games"),
                    Some("/home/user")
                ),
                Some("/home/user/games".to_string()),
                "{cwd}"
            );
        }
    }

    #[test]
    fn an_unusable_original_directory_falls_back_to_home() {
        let cwd = Some("/tmp/.mount_GBBoxAbCdEf/usr");
        for owd in [
            None,
            Some(""),
            Some("relative/dir"),
            Some("/tmp/.mount_GBBoxAbCdEf/usr/bin"),
        ] {
            assert_eq!(
                working_dir(cwd, Some(APPDIR), owd, Some("/home/user")),
                Some("/home/user".to_string()),
                "{owd:?}"
            );
        }
        let missing_owd = plan_current_dir(
            cwd,
            Some(APPDIR),
            Some("/home/user/deleted"),
            Some("/home/user"),
            |dir| dir != "/home/user/deleted",
        );
        assert_eq!(missing_owd, Some("/home/user".to_string()));
    }

    #[test]
    fn without_a_usable_original_or_home_directory_the_root_is_used() {
        let cwd = Some("/tmp/.mount_GBBoxAbCdEf/usr");
        assert_eq!(
            working_dir(cwd, Some(APPDIR), None, None),
            Some("/".to_string())
        );
        assert_eq!(
            working_dir(
                cwd,
                Some(APPDIR),
                Some("/tmp/.mount_GBBoxAbCdEf"),
                Some("/tmp/.mount_GBBoxAbCdEf/home")
            ),
            Some("/".to_string())
        );
        let nothing_exists = plan_current_dir(
            cwd,
            Some(APPDIR),
            Some("/home/user"),
            Some("/home/user"),
            |_| false,
        );
        assert_eq!(nothing_exists, Some("/".to_string()));
    }

    #[test]
    fn a_working_directory_outside_the_appimage_is_left_alone() {
        for cwd in ["/home/user", "/tmp", "/tmp/.mount_GBBoxAbCdEfXYZ/usr"] {
            assert_eq!(
                working_dir(
                    Some(cwd),
                    Some(APPDIR),
                    Some("/home/user"),
                    Some("/home/user")
                ),
                None,
                "{cwd}"
            );
        }
        // An unknown working directory (deleted, or not valid UTF-8) is left alone.
        assert_eq!(
            working_dir(None, Some(APPDIR), Some("/home/user"), Some("/home/user")),
            None
        );
    }

    #[test]
    fn without_an_appimage_directory_the_working_directory_is_left_alone() {
        let cwd = Some("/tmp/.mount_GBBoxAbCdEf/usr");
        for appdir in [None, Some(""), Some("/"), Some("//")] {
            assert_eq!(
                working_dir(cwd, appdir, Some("/home/user"), Some("/home/user")),
                None,
                "{appdir:?}"
            );
        }
    }

    #[test]
    fn a_command_gets_the_planned_working_directory_unless_it_already_has_one() {
        let changes = EnvChanges {
            current_dir: Some("/home/user".to_string()),
            ..EnvChanges::default()
        };
        #[allow(clippy::disallowed_methods)]
        let mut bare = Command::new("xdg-open");
        changes.apply_to(&mut bare);
        assert_eq!(
            bare.get_current_dir(),
            Some(std::path::Path::new("/home/user"))
        );

        #[allow(clippy::disallowed_methods)]
        let mut emulator = Command::new("/opt/vice/bin/x64sc");
        emulator.current_dir("/opt/vice/bin");
        changes.apply_to(&mut emulator);
        assert_eq!(
            emulator.get_current_dir(),
            Some(std::path::Path::new("/opt/vice/bin"))
        );
    }

    #[test]
    fn outside_an_appimage_a_built_command_inherits_the_environment_unchanged() {
        // The test process is not an AppImage, so APPDIR is unset.
        assert!(std::env::var_os("APPDIR").is_none());
        let mut command = command("mdb-tables");
        assert_eq!(command.get_program(), "mdb-tables");
        assert_eq!(env_overrides(&command), BTreeMap::new());
        assert_eq!(command.get_current_dir(), None);
        apply(&mut command);
        assert_eq!(env_overrides(&command), BTreeMap::new());
        assert_eq!(command.get_current_dir(), None);
    }
}
