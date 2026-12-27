import SwiftUI

/// The words on the record's label.
struct NowPlaying: View {
    let title: String
    let artist: String
    let status: String

    var body: some View {
        VStack(alignment: .center, spacing: 5) {
            Text(title)
                .font(.title2)
                .fontWeight(.semibold)
                .foregroundStyle(.white)
            if !artist.isEmpty {
                Text(artist)
                    .font(.body)
                    .foregroundStyle(.white)
                    .opacity(0.78)
            }
            Text(status)
                .font(.footnote)
                .fontWeight(.medium)
                .foregroundStyle(.white)
                .opacity(0.78)
        }
    }
}
