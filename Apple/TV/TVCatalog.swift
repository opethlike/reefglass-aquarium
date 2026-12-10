import SwiftUI
import ImageIO

// Downsample on demand so that browsing the full catalog never loads every original.
@MainActor private enum TVPortrait {
    static let cache: NSCache<NSString, UIImage> = {
        let cache = NSCache<NSString, UIImage>()
        cache.totalCostLimit = 18 * 1024 * 1024
        return cache
    }()
    static func image(for animal: TVAnimal, stage: String = "mature") -> UIImage? {
        let juvenile = stage == "young" ? Bundle.main.url(forResource: "young-" + animal.id, withExtension: "webp") : nil
        let key = (juvenile?.lastPathComponent ?? animal.portrait) as NSString
        if let cached = cache.object(forKey: key) { return cached }
        guard let url = juvenile ?? Bundle.main.url(forResource: animal.portrait, withExtension: "webp", subdirectory: "Aquarium/Art"),
              let source = CGImageSourceCreateWithURL(url as CFURL, nil),
              let cg = CGImageSourceCreateThumbnailAtIndex(source, 0, [
                kCGImageSourceCreateThumbnailFromImageAlways: true,
                kCGImageSourceThumbnailMaxPixelSize: 360,
                kCGImageSourceShouldCacheImmediately: true
              ] as CFDictionary) else { return nil }
        let image = UIImage(cgImage: cg)
        cache.setObject(image, forKey: key, cost: cg.bytesPerRow * cg.height)
        return image
    }
}

struct TVCatalog: View {
    @ObservedObject var tank: TVTank
    let done: () -> Void
    @State private var fish = true
    @State private var query = ""
    @State private var residentsOnly = false
    @State private var page = 0
    @State private var selected: TVAnimal?
    private let pageSize = 16

    private func normalizedSearch(_ value: String) -> String {
        value
            .replacingOccurrences(of: "'", with: "")
            .replacingOccurrences(of: "’", with: "")
    }

    private var filtered: [TVAnimal] {
        let search = normalizedSearch(query.trimmingCharacters(in: .whitespacesAndNewlines))
        return tank.catalog.filter { animal in
            animal.fish == fish &&
            (!residentsOnly || tank.number(animal, stage: "mature") + tank.number(animal, stage: "young") > 0) &&
            (search.isEmpty || normalizedSearch(animal.name).localizedCaseInsensitiveContains(search) ||
             normalizedSearch(animal.latin).localizedCaseInsensitiveContains(search))
        }
    }
    var body: some View {
        Group {
            if let selected {
                TVAnimalDetail(tank: tank, animal: selected, back: { self.selected = nil })
            } else {
                collection.onExitCommand { done() }
            }
        }
        .frame(width: 950)
        .padding(38)
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 32))
        .padding(.vertical, 8)
    }

    private var collection: some View {
        let list = filtered
        let pages = max(1, (list.count + pageSize - 1) / pageSize)
        let visiblePage = min(page, pages - 1)
        return VStack(alignment: .leading, spacing: 18) {
            HStack {
                Text("Animal collection").font(.title2.bold())
                Spacer()
                Button("Done", action: done)
            }
            HStack(spacing: 22) {
                Picker("Collection", selection: $fish) {
                    Text("Fish").tag(true)
                    Text("Invertebrates").tag(false)
                }
                .pickerStyle(.segmented)
                Button(residentsOnly ? "Show all" : "In my reef") { residentsOnly.toggle() }
            }
            TextField("Search common or scientific name", text: $query)
                .textInputAutocapitalization(.never)
            if list.isEmpty {
                Text("No matching animals").foregroundStyle(.secondary).frame(maxHeight: .infinity)
            } else {
                ScrollViewReader { scroll in
                    ScrollView {
                        LazyVGrid(columns: [.init(.flexible()), .init(.flexible())], alignment: .leading, spacing: 18) {
                            ForEach(list.dropFirst(visiblePage * pageSize).prefix(pageSize)) { animal in
                                Button { selected = animal } label: {
                                    HStack(spacing: 12) {
                                        if let image = TVPortrait.image(for: animal) {
                                            Image(uiImage: image).resizable().scaledToFit().frame(width: 82, height: 62)
                                        }
                                        Text(animal.name).multilineTextAlignment(.leading).lineLimit(2)
                                            .font(.system(size: 24, weight: .medium))
                                        Spacer(minLength: 0)
                                    }.frame(height: 76)
                                }
                                .accessibilityIdentifier("animal-\(animal.id)")
                                .id(animal.id)
                            }
                        }.padding(10)
                    }
                    .onChange(of: visiblePage) { newPage in
                        if list.indices.contains(newPage * pageSize) { scroll.scrollTo(list[newPage * pageSize].id, anchor: .top) }
                    }
                }
            }
            if pages > 1 {
                HStack {
                    Button("Previous") { page = max(0, visiblePage - 1) }.disabled(visiblePage == 0)
                    Spacer()
                    Text("\(visiblePage + 1) of \(pages)").font(.callout).foregroundStyle(.secondary)
                    Spacer()
                    Button("Next") { page = visiblePage + 1 }.disabled(visiblePage + 1 == pages)
                }
            }
        }
        .onChange(of: fish) { _ in page = 0 }
        .onChange(of: residentsOnly) { _ in page = 0 }
        .onChange(of: query) { _ in page = 0 }
    }
}

private struct TVAnimalDetail: View {
    @ObservedObject var tank: TVTank
    let animal: TVAnimal
    let back: () -> Void
    @State private var stage = "mature"
    @State private var risks: [String] = []
    @State private var confirm = false
    @State private var message = ""

    var body: some View {
        VStack(alignment: .leading, spacing: 24) {
            HStack {
                Text(animal.name).font(.title2.bold())
                Spacer()
                Button("Back", action: back)
            }
            Text(animal.latin).italic().foregroundStyle(.secondary)
            if let image = TVPortrait.image(for: animal, stage: stage) {
                Image(uiImage: image).resizable().scaledToFit().frame(maxWidth: .infinity).frame(height: 190)
                    .accessibilityHidden(true)
            }
            if animal.fish {
                Picker("Life stage", selection: $stage) {
                    Text("Young").tag("young")
                    Text("Mature").tag("mature")
                }.pickerStyle(.segmented)
                if stage == "young" { Text("Grows to adult size over 12 hours in the reef.").font(.callout) }
            }
            Text("\(animal.length(at: stage).formatted()) cm\(animal.measure.map { " " + $0 } ?? "") · \(tank.number(animal, stage: stage)) in your reef")
                .font(.callout)
                .accessibilityIdentifier("animalSizeAndCount")
            if let rating = animal.rating {
                Text(rating == "Yes" ? "Reef compatible" : "Reef compatible with caution")
                    .font(.callout).foregroundStyle(.secondary)
            }
            HStack {
                Button("Add to reef") {
                    risks = tank.warnings(animal, stage: stage)
                    if risks.isEmpty { change(true) } else { confirm = true }
                }.accessibilityIdentifier("addAnimal")
                Button("Remove one") { change(false) }
                    .disabled(tank.number(animal, stage: stage) == 0)
            }
            Text(message).font(.callout).foregroundStyle(.secondary)
        }
        .onChange(of: stage) { _ in message = "" }
        .onExitCommand { back() }
        .alert("Possible predation", isPresented: $confirm) {
            Button("Cancel", role: .cancel) {}
            Button("Add anyway") { change(true) }
        } message: { Text(risks.joined(separator: "\n")) }
    }

    private func change(_ adding: Bool) {
        if tank.change(animal, stage: stage, adding: adding) {
            message = "\(animal.name) \(adding ? "added" : "removed")."
        } else if adding {
            message = animal.fish ? "The reef holds 36 fish." : "All 16 invertebrate spots are occupied."
        }
    }
}
