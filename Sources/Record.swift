import Foundation
import SwiftUI

private let styles = JS.import("@swiftuijs/ui/style/index.css")

struct Song {
    let title: String
    let artist: String
    let cover: String?
}

private struct Spot {
    let x: Double
    let y: Double
    let size: Double
    let stretch: Double
}

private struct Shift {
    var x = 0.0
    var y = 0.0
    var scale = 1.0
}

private var roll: Spring? = nil
private var turning: JS = nil
private var speeding: JS = nil
private var shifts: [Shift] = []  // where each piece of the page is on its way from
private var moves: [JS] = []
private var timer: JS = nil
private var onLook: JS = nil

/// cisum's record: the cover is the disc, under cisum's own grooves and gloss, with the song on the label.
/// It rolls in when a song starts, and rolls away when the music stops.
struct Record: View {
    @State private var song: Song? = nil  // the last one, kept so it can roll away
    @State private var isPlaying = false

    var body: some View {
        VStack {
            Vinyl(song: song)
        }
        .html("div", id: "song", ["inert": !isPlaying])
        .onAppear {
            // Checks again while the tab is being looked at.
            onLook = JS({ Task { await check() } })
            document.addEventListener("visibilitychange", onLook)
            timer = window.setInterval(onLook, 15000)
            Task { await check() }
        }
        .onDisappear {
            window.clearInterval(timer)
            document.removeEventListener("visibilitychange", onLook)
            document.body.classList.remove("music")
        }
        .onChange(of: isPlaying, initial: true) {
            rearrange(isPlaying)
            spin(isPlaying)
        }
    }

    func check() async {
        if document.hidden == true { return }
        do {
            let next = try await window.fetch("/api/now-playing").value.json().value.song
            if next != nil && next.playing == true {
                let cover = next.artwork_url == nil ? nil : String(next.artwork_url)
                if let cover { await ready(cover) }
                song = Song(title: String(next.title), artist: String(next.artist), cover: cover)
            }
            isPlaying = next != nil && next.playing == true
        } catch {
            // No server: the page is fine without a song
        }
    }
}

struct Vinyl: View {
    let song: Song?
    @State private var broken = ""  // a cover that would not load

    var body: some View {
        Link(destination: URL(string: "https://cisum.studio")!) {
            VStack {
                if let cover = song?.cover, cover != broken {
                    Image(cover)
                        .html("img", class: "cover", ["referrerPolicy": "no-referrer", "onError": { broken = cover }])
                        .id(cover)
                }
                Image("/vinyl/grooves.avif").html("img", class: "grooves")
                Image("/vinyl/overlay.webp")
            }
            .html("div", class: "disc", ["aria-hidden": true])
            Image("/vinyl/center.webp").html("img", class: "center")
            VStack {
                if let song {
                    NowPlaying(title: song.title, artist: song.artist, status: "Playing in cisum")
                }
            }
            .html("div", class: "words")
        }
        .html("a", ["data-id": "record"])
    }
}

/// Shown in the Code layer while a song plays.
let recordSource = JS.source("Vinyl")

/// Has the cover ready first, so the record never arrives blank.
private func ready(_ cover: String) async {
    let image = window.Image()
    image.referrerPolicy = "no-referrer"
    image.src = JS(cover)
    let late = window.Promise({ (done: JS) in window.setTimeout(done, 2500) })
    do {
        _ = try await window.Promise.race([image.decode(), late]).value
    } catch {
        // It arrives without a cover
    }
}

/// Where a piece of the page is laid out, and how big it is there.
private func spot(_ piece: JS) -> Spot {
    let corner = place(piece, in: find("#pixels"))
    let style = window.getComputedStyle(piece)
    let icon = piece.querySelector("img")
    return Spot(x: corner.x, y: corner.y, size: icon == nil ? Double(window.parseFloat(style.fontSize)) : Double(icon.offsetWidth),
                stretch: Double(window.parseFloat(style.fontStretch)))
}

/// Switches the front page between its two layouts and slides every piece from where it is now to where it goes.
private func rearrange(_ music: Bool) {
    if document.body.classList.contains("music") == JS(music) { return }
    let pieces = Array(document.querySelectorAll("#pixels>h1,#pixels>p,#pixels>.links,#pixels>.roles>li,#pixels>.apps>*"))
    let before = pieces.map { spot($0) }
    for move in moves { move.stop() }
    moves = []
    document.body.classList.toggle("music", music)
    window.dispatchEvent(window.Event("music"))
    rollRecord(music)
    if shifts.isEmpty { shifts = pieces.map { _ in Shift() } }
    if calmMotion().matches == true { return }
    for (i, piece) in pieces.enumerated() {
        if piece.classList.contains("loose") == true {  // Gravity has this one
            shifts[i] = Shift()
            settle(piece)
            continue
        }
        let old = before[i]
        let next = spot(piece)
        // Halfway through an earlier move, this starts where the piece really is.
        let shift = Shift(x: old.x + shifts[i].x - next.x, y: old.y + shifts[i].y - next.y, scale: shifts[i].scale * old.size / next.size)
        let show = { (t: Double) in
            shifts[i] = Shift(x: shift.x * (1 - t), y: shift.y * (1 - t), scale: lerp(shift.scale, 1, t))
            piece.style.translate = JS("\(shifts[i].x)px \(shifts[i].y)px")
            piece.style.scale = JS("\(shifts[i].scale)")
            if old.stretch != next.stretch { piece.style.fontStretch = JS("\(lerp(old.stretch, next.stretch, t))%") }
        }
        show(0)
        piece.style.transformOrigin = "0 0"
        moves.append(Motion.animate(0, 1, type: "spring", bounce: 0, duration: 0.9, delay: i > 7 ? Double(i - 7) * 0.025 : 0,
                                    onUpdate: { (t: JS) in show(Double(t)) }, onComplete: { settle(piece) }))
    }
}

private func settle(_ piece: JS) {
    for name in ["translate", "scale", "font-stretch", "transform-origin"] { piece.style.removeProperty(name) }
}

/// Rolls the record in like a wheel, from the side on a computer and from below on a phone.
private func rollRecord(_ music: Bool) {
    if roll == nil {
        roll = Spring(stiffness: 60, damping: 15.5) {
            let away = 1 - roll!.now
            let record = find("#song a")
            let isPhone = Double(window.innerWidth) <= 720
            record.style.translate = JS(isPhone ? "0 \(away * 85)%" : "\(away * 85)% 0")
            record.style.visibility = JS(away > 0.999 ? "hidden" : "visible")
            find("#song .disc").style.rotate = JS("\(away * 200)deg")
        }
    }
    roll!.go(to: music ? 1 : 0)
}

/// The platter picks up speed and coasts down the way cisum's does (VinylSpin.swift), instead of snapping.
private func spin(_ music: Bool) {
    if calmMotion().matches == true { return }
    if turning == nil {
        if !music { return }
        // Made here and not in CSS: Stack moves this element, which would restart a CSS animation.
        turning = find("#song .disc").animate(["transform": ["rotate(0)", "rotate(1turn)"]] as JS, duration: 360 / 35 * 1000.0, iterations: Double.infinity)
        turning.playbackRate = 0
    }
    if speeding != nil { speeding.stop() }
    if music { turning.play() }
    let settling = music ? 0.6 : 0.67
    speeding = Motion.animate(Double(turning.playbackRate), music ? 1 : 0, duration: 3.5,
                              ease: { (t: Double) in 1 - exp(-t * 3.5 / settling) },
                              onUpdate: { (rate: JS) in turning.playbackRate = rate },
                              onComplete: { if !music { turning.pause() } })
}
