import AppKit
import Carbon

private let bindings: [(Int, Int, String)] = [
    (kVK_ANSI_Equal, 0, "in"), (kVK_ANSI_Equal, shiftKey, "in"),
    (kVK_ANSI_Minus, 0, "out"), (kVK_ANSI_0, 0, "reset"),
    (kVK_ANSI_KeypadPlus, 0, "in"), (kVK_ANSI_KeypadMinus, 0, "out"),
    (kVK_ANSI_Keypad0, 0, "reset")
]
private let signature: OSType = 0x4F5A4F4D
private func logError(_ text: String) {
    FileHandle.standardError.write(Data(("Orca zoom: " + text + "\n").utf8))
}
final class ZoomHotkey {
    private var refs = [Int:EventHotKeyRef]()
    private var handler: EventHandlerRef?
    private var observer: NSObjectProtocol?
    private var process: Process?
    private var pending = [String]()
    private var timer: Timer?
    private let tool = URL(fileURLWithPath: CommandLine.arguments[0]).deletingLastPathComponent().appendingPathComponent("zoom-visible")
    private var active: Bool {
        NSWorkspace.shared.frontmostApplication?.bundleIdentifier == "com.stablyai.orca"
    }

    func register() -> [OSStatus] {
        bindings.enumerated().map { i, binding in
            guard refs[i] == nil else { return noErr }
            var ref: EventHotKeyRef?
            let result = RegisterEventHotKey(UInt32(binding.0),UInt32(cmdKey | optionKey | binding.1),
                EventHotKeyID(signature:signature,id:UInt32(i+1)),GetApplicationEventTarget(),0,&ref)
            if result == noErr, let ref { refs[i] = ref }
            else { logError("key \(i+1) status \(result)") }
            return result
        }
    }
    func unregister() {
        for ref in refs.values { UnregisterEventHotKey(ref) }
        refs.removeAll()
        pending.removeAll()
        timer?.invalidate()
    }
    private func syncKeys() {
        if active { _ = register() } else { unregister() }
    }
    private func receive(_ id: Int) {
        guard active, bindings.indices.contains(id-1) else { return }
        let command = bindings[id-1].2
        if command == "reset" { pending.removeAll() }
        guard pending.count < 24 else { return }
        pending.append(command)
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: 0.075, repeats:false) { [weak self] _ in self?.runNext() }
    }
    private func runNext() {
        guard process == nil, active, !pending.isEmpty else { return }
        let job = Process()
        job.executableURL = tool
        job.arguments = pending
        pending.removeAll()
        job.terminationHandler = { [weak self] child in
            DispatchQueue.main.async {
                guard let self else { return }
                self.process = nil
                if child.terminationStatus != 0 { self.pending.removeAll() }
                self.runNext()
            }
        }
        process = job
        do { try job.run() } catch { process = nil; logError("runner unavailable") }
    }
    func start() {
        var event = EventTypeSpec(eventClass: OSType(kEventClassKeyboard),eventKind: UInt32(kEventHotKeyPressed))
        let result = InstallEventHandler(GetApplicationEventTarget(), { _,event,context in
            guard let event, let context else {return OSStatus(eventNotHandledErr)}
            var id = EventHotKeyID()
            guard GetEventParameter(event,EventParamName(kEventParamDirectObject),EventParamType(typeEventHotKeyID),nil,
                MemoryLayout<EventHotKeyID>.size,nil,&id)==noErr,id.signature==signature else { return OSStatus(eventNotHandledErr) }
            Unmanaged<ZoomHotkey>.fromOpaque(context).takeUnretainedValue().receive(Int(id.id))
            return noErr
        },1,&event,Unmanaged.passUnretained(self).toOpaque(),&handler)
        guard result==noErr else {logError("handler \(result)");exit(1)}
        observer=NSWorkspace.shared.notificationCenter.addObserver(forName:NSWorkspace.didActivateApplicationNotification,object:nil,queue:.main){[weak self] _ in self?.syncKeys()}
        syncKeys()
    }
}
let app=NSApplication.shared
app.setActivationPolicy(.prohibited)
let hotkeys=ZoomHotkey()
if CommandLine.arguments.contains("--check") {
    let result = hotkeys.register()
    hotkeys.unregister()
    print(result)
    exit(result.allSatisfy{$0==noErr} ? 0:1)
}
hotkeys.start()
withExtendedLifetime(hotkeys){app.run()}
