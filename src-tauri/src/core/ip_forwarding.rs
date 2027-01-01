//! Lets other devices use this Mac as their router.
//!
//! macOS forgets forwarding at every restart, so it is kept by a startup file.

#[cfg(target_os = "macos")]
const STARTUP_FILE: &str = "/Library/LaunchDaemons/com.custom.ipforwarding.plist";

#[cfg(target_os = "macos")]
const STARTUP_PLIST: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.custom.ipforwarding</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/sbin/sysctl</string>
        <string>-w</string>
        <string>net.inet.ip.forwarding=1</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
</dict>
</plist>
"#;

#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize, specta::Type)]
pub struct IpForwarding {
    /// Forwarding is on right now.
    pub enabled: bool,
    /// Forwarding comes back after a restart.
    pub at_startup: bool,
}

/// The current state, or nothing where the app does not manage forwarding.
#[cfg(not(target_os = "macos"))]
pub fn status() -> anyhow::Result<Option<IpForwarding>> {
    Ok(None)
}

#[cfg(target_os = "macos")]
pub fn status() -> anyhow::Result<Option<IpForwarding>> {
    let mut value: libc::c_int = 0;
    let mut size = std::mem::size_of::<libc::c_int>();
    // SAFETY: the name is a C string, and `value` and `size` describe one writable `c_int`.
    let result = unsafe {
        libc::sysctlbyname(
            c"net.inet.ip.forwarding".as_ptr(),
            (&raw mut value).cast(),
            &raw mut size,
            std::ptr::null_mut(),
            0,
        )
    };
    if result != 0 {
        return Err(std::io::Error::last_os_error().into());
    }
    Ok(Some(IpForwarding {
        enabled: value != 0,
        at_startup: std::path::Path::new(STARTUP_FILE).exists(),
    }))
}

#[cfg(target_os = "macos")]
fn script(enable: bool) -> String {
    if enable {
        format!(
            "umask 022; /usr/sbin/sysctl -w net.inet.ip.forwarding=1 \
             && /usr/bin/printf '%s' '{STARTUP_PLIST}' > {STARTUP_FILE} \
             && /usr/sbin/chown root:wheel {STARTUP_FILE} && /bin/chmod 644 {STARTUP_FILE}"
        )
    } else {
        format!("/bin/rm -f {STARTUP_FILE} && /usr/sbin/sysctl -w net.inet.ip.forwarding=0")
    }
}

#[cfg(not(target_os = "macos"))]
pub fn set(_enable: bool) -> anyhow::Result<()> {
    anyhow::bail!("IP forwarding is only managed on macOS")
}

/// Changes forwarding now and for later restarts. macOS asks for the password;
/// closing that prompt changes nothing and is not an error.
#[cfg(target_os = "macos")]
pub fn set(enable: bool) -> anyhow::Result<()> {
    const CANCELLED: &str = "(-128)";
    let escape = |text: &str| text.replace('\\', "\\\\").replace('"', "\\\"");
    let command = format!(
        r#"do shell script "{}" with administrator privileges with prompt "{}""#,
        escape(&script(enable)),
        escape(&clash_verge_i18n::t!("service.adminForwardingPrompt")),
    );
    let output = std::process::Command::new("/usr/bin/osascript")
        .args(["-e", &command])
        .output()?;
    let message = String::from_utf8_lossy(&output.stderr);
    if output.status.success() || message.contains(CANCELLED) {
        return Ok(());
    }
    anyhow::bail!("failed to change IP forwarding: {}", message.trim())
}

#[cfg(all(test, target_os = "macos"))]
mod tests {
    use super::*;

    #[test]
    fn reads_the_current_state() {
        assert!(matches!(status(), Ok(Some(_))));
    }

    #[test]
    fn scripts_are_valid_shell() {
        for enable in [true, false] {
            let checked = std::process::Command::new("/bin/sh")
                .args(["-n", "-c", &script(enable)])
                .status();
            assert!(checked.is_ok_and(|status| status.success()));
        }
    }
}
