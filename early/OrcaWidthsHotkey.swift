import AppKit
import Carbon

enum SplitAxis: UInt32, CaseIterable {
    case horizontal = 1
    case vertical = 2

    var keyCode: UInt32 {
        self == .horizontal ? UInt32(kVK_ANSI_I) : UInt32(kVK_ANSI_O)
    }

    var keyLabel: String { self == .horizontal ? "I" : "O" }
    var commandArguments: [String] { self == .horizontal ? [] : ["--vertical"] }
}

final class OrcaWidthsHotkey {
    private static let originalOrcaID = "com.stablyai.orca"
    private static let hotKeySignature: OSType = 0x4F574944
    private var hotKeys: [SplitAxis: EventHotKeyRef] = [:]
    private var running: Process?
    private var handler: EventHandlerRef?
    private var activationObserver: NSObjectProtocol?
    private let command: URL

    init(command: URL) {
        self.command = command
    }

    func start() -> OSStatus {
        var event = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
        let result = InstallEventHandler(GetApplicationEventTarget(), { _, event, context in
            guard let event, let context else { return OSStatus(eventNotHandledErr) }
            var identifier = EventHotKeyID()
            let read = GetEventParameter(
                event, EventParamName(kEventParamDirectObject), EventParamType(typeEventHotKeyID),
                nil, MemoryLayout<EventHotKeyID>.size, nil, &identifier
            )
            guard read == noErr, identifier.signature == OrcaWidthsHotkey.hotKeySignature,
                  let axis = SplitAxis(rawValue: identifier.id) else {
                return OSStatus(eventNotHandledErr)
            }
            Unmanaged<OrcaWidthsHotkey>.fromOpaque(context).takeUnretainedValue().equalize(axis)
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

    func register(_ axis: SplitAxis) -> OSStatus {
        if hotKeys[axis] != nil { return noErr }
        var hotKey: EventHotKeyRef?
        let identifier = EventHotKeyID(signature: Self.hotKeySignature, id: axis.rawValue)
        let status = RegisterEventHotKey(
            axis.keyCode, UInt32(cmdKey | optionKey), identifier,
            GetApplicationEventTarget(), 0, &hotKey
        )
        if status == noErr, let hotKey {
            hotKeys[axis] = hotKey
        }
        return status
    }

    private func syncRegistration() {
        guard Self.orcaIsFrontmost else {
            unregister()
            return
        }
        for axis in SplitAxis.allCases where register(axis) != noErr {
            let message = "Orca Widths: could not register Command+Option+\(axis.keyLabel).\n"
            FileHandle.standardError.write(Data(message.utf8))
        }
    }

    func unregister() {
        for hotKey in hotKeys.values {
            UnregisterEventHotKey(hotKey)
        }
        hotKeys.removeAll()
    }

    private func equalize(_ axis: SplitAxis) {
        guard Self.orcaIsFrontmost, running?.isRunning != true else { return }
        let process = Process()
        process.executableURL = command
        process.arguments = axis.commandArguments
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
if CommandLine.arguments.contains("--check-vertical-registration") {
    let status = shortcut.register(.vertical)
    shortcut.unregister()
    print("Command+Option+O registration status: \(status)")
    exit(status == noErr ? 0 : 1)
}
let status = shortcut.start()
guard status == noErr else { exit(1) }
withExtendedLifetime(shortcut) { app.run() }
