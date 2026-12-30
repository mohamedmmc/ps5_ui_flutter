// Plays a score with the recorded instruments of GarageBand (.exs), without opening GarageBand and without a sound out
// of the speakers: AVAudioEngine renders offline, and every note falls on its sample.
//   swiftc -O orchestra.swift -o orchestra && ./orchestra score.json
//   ./orchestra --room 4 out.wav     the answer of one of Apple's rooms (a click played in it), for the reverbs
// { "sr": 44100, "tracks": [ { "exs": "/…/Harp.exs", "out": "/…/harp.wav", "s": 71.2, "ev": [[t, type, a, b], …] } ] }
//   type 0: note (pitch, velocity) ; 1: end of a note (pitch)
import AVFoundation

struct Track: Decodable { let exs: String; let out: String; let s: Double; let ev: [[Double]] }
struct Score: Decodable { let sr: Double; let tracks: [Track] }

func file(_ path: String, _ sr: Double) throws -> AVAudioFile {
  try AVAudioFile(forWriting: URL(fileURLWithPath: path), settings: [
    AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: sr, AVNumberOfChannelsKey: 2, AVLinearPCMBitDepthKey: 32,
    AVLinearPCMIsFloatKey: true, AVLinearPCMIsNonInterleaved: false], commonFormat: .pcmFormatFloat32, interleaved: false)
}

func room(_ preset: Int, _ path: String) throws {
  let sr = 44100.0, f = AVAudioFormat(standardFormatWithSampleRate: sr, channels: 2)!
  let engine = AVAudioEngine(), player = AVAudioPlayerNode(), reverb = AVAudioUnitReverb()
  engine.attach(player); engine.attach(reverb)
  engine.connect(player, to: reverb, format: f); engine.connect(reverb, to: engine.mainMixerNode, format: f)
  try engine.enableManualRenderingMode(.offline, format: f, maximumFrameCount: 512)
  reverb.loadFactoryPreset(AVAudioUnitReverbPreset(rawValue: preset)!); reverb.wetDryMix = 100
  try engine.start()
  let click = AVAudioPCMBuffer(pcmFormat: f, frameCapacity: 4096)!
  click.frameLength = 4096
  for c in 0..<2 { memset(click.floatChannelData![c], 0, 4096 * 4); click.floatChannelData![c][0] = 1 }
  player.scheduleBuffer(click); player.play()
  let out = try file(path, sr), b = AVAudioPCMBuffer(pcmFormat: engine.manualRenderingFormat, frameCapacity: 512)!
  for _ in 0..<Int(sr * 4 / 512) { _ = try engine.renderOffline(512, to: b); try out.write(from: b) }
}

func play(_ tr: Track, _ sr: Double) throws {
  let engine = AVAudioEngine(), sampler = AVAudioUnitSampler(), n: AVAudioFrameCount = 512
  let f = AVAudioFormat(standardFormatWithSampleRate: sr, channels: 2)!
  engine.attach(sampler); engine.connect(sampler, to: engine.mainMixerNode, format: f)
  try engine.enableManualRenderingMode(.offline, format: f, maximumFrameCount: n); try engine.start()
  try sampler.loadInstrument(at: URL(fileURLWithPath: tr.exs)); sampler.overallGain = 0
  // At the same instant, the end of a note comes before the start of the next one.
  let ev = tr.ev.sorted { $0[0] != $1[0] ? $0[0] < $1[0] : $0[1] > $1[1] }
  let out = try file(tr.out, sr), b = AVAudioPCMBuffer(pcmFormat: engine.manualRenderingFormat, frameCapacity: n)!
  let total = AVAudioFramePosition(tr.s * sr)
  var at: AVAudioFramePosition = 0, i = 0
  let when = { (k: Int) in AVAudioFramePosition((ev[k][0] * sr).rounded()) }
  while at < total {
    while i < ev.count && when(i) <= at {
      let e = ev[i]
      if e[1] == 0 { sampler.startNote(UInt8(e[2]), withVelocity: UInt8(max(1, min(127, e[3]))), onChannel: 0) }
      else { sampler.stopNote(UInt8(e[2]), onChannel: 0) }
      i += 1
    }
    var m = min(AVAudioFramePosition(n), total - at)
    if i < ev.count { m = min(m, max(1, when(i) - at)) }
    guard try engine.renderOffline(AVAudioFrameCount(m), to: b) == .success else { throw NSError(domain: "render", code: 1) }
    try out.write(from: b); at += m
  }
  engine.stop()
}

let args = CommandLine.arguments
if args[1] == "--room" { try room(Int(args[2])!, args[3]); exit(0) }
let score = try JSONDecoder().decode(Score.self, from: Data(contentsOf: URL(fileURLWithPath: args[1])))
for t in score.tracks {
  do { try autoreleasepool { try play(t, score.sr) } } catch { print("ERROR \(t.exs): \(error)") }
}
