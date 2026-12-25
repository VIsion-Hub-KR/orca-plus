import AppKit
import Carbon

final class OrcaWidthsHotkey {
    private static let originalOrcaID = "com.stablyai.orca"
    private var hotKey: EventHotKeyRef?
    private var running: Process?
    private var handler: EventHandlerRef?
    private var activationObserver: NSObjectProtocol?
    private let command: URL

    init(command: URL) {
        self.command = command
    }

    func start() -> OSStatus {
        var event = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
        let result = InstallEventHandler(GetApplicationEventTarget(), { _, _, context in
            guard let context else { return OSStatus(eventNotHandledErr) }
            Unmanaged<OrcaWidthsHotkey>.fromOpaque(context).takeUnretainedValue().equalize()
            return OSStatus(noErr)
        }, 1, &event, Unmanaged.passUnretained(self).toOpaque(), &handler)
        guard result == noErr else { return result }
        activationObserver = NSWorkspace.shared.notificationCenter.addObserver(
            forName: NSWorkspace.didActivateApplicationNotification, object: nil, queue: .main
        ) { [weak self] _ in self?.syncRegistration() }
        syncRegistration()
        return result
    }

    private static var orcaIsFrontmost: Bool {
        NSWorkspace.shared.frontmostApplication?.bundleIdentifier == originalOrcaID
    }

    @discardableResult
    func register() -> OSStatus {
        if hotKey != nil { return noErr }
        let identifier = EventHotKeyID(signature: 0x4F574944, id: 1)
        return RegisterEventHotKey(
            UInt32(kVK_ANSI_I), UInt32(cmdKey | optionKey), identifier,
            GetApplicationEventTarget(), 0, &hotKey
        )
    }

    private func syncRegistration() {
        if Self.orcaIsFrontmost {
            if register() != noErr {
                FileHandle.standardError.write(Data("Orca Widths: could not register Command+Option+I.\n".utf8))
            }
        } else {
            unregister()
        }
    }

    func unregister() {
        if let hotKey {
            UnregisterEventHotKey(hotKey)
            self.hotKey = nil
        }
    }

    private func equalize() {
        guard Self.orcaIsFrontmost, running?.isRunning != true else { return }
        let process = Process()
        process.executableURL = command
        do {
            try process.run()
            running = process
        } catch {
            FileHandle.standardError.write(Data("Orca Widths: could not start the layout command.\n".utf8))
        }
    }
}

guard CommandLine.arguments.count >= 2 else { exit(2) }
let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let shortcut = OrcaWidthsHotkey(command: URL(fileURLWithPath: CommandLine.arguments[1]))
if CommandLine.arguments.contains("--check-registration") {
    let status = shortcut.register()
    shortcut.unregister()
    print("Registration status: \(status)")
    exit(status == noErr ? 0 : 1)
}
let status = shortcut.start()
guard status == noErr else { exit(1) }
withExtendedLifetime(shortcut) { app.run() }
