# Reefglass

[![Try Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20in%20Browser-0e7490?style=flat-square)](https://opethlike.github.io/reefglass-aquarium/)
[![Good First Issues](https://img.shields.io/github/issues/opethlike/reefglass-aquarium/good%20first%20issue?label=good%20first%20issues&color=22c55e&style=flat-square)](https://github.com/opethlike/reefglass-aquarium/labels/good%20first%20issue)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

Reefglass is an offline, zero-dependency saltwater aquarium simulator for browsers (WebGL + Canvas 2D), macOS, iPhone and Apple TV. Stock a coral reef with your own fish and invertebrates, or switch to **Drifting Reef** and watch visitors come and go. On a Mac you can let the aquarium swim behind your desktop icons.

**[Try Reefglass live in your browser →](https://opethlike.github.io/reefglass-aquarium/)**

## Start here: your first Reefglass PR

Try the live demo above, then pick one of these small tasks. None requires Xcode.

- **[Clean up the shared reef banner (#113)](https://github.com/opethlike/reefglass-aquarium/issues/113):** Fix the wording and resident counts in the browser.
- **[Test saved visitor schedules (#66)](https://github.com/opethlike/reefglass-aquarium/issues/66):** Add one focused Node test for Drifting Reef timer defaults and limits. No simulation changes needed.
- **[Show faded controls when you tab to them (#68)](https://github.com/opethlike/reefglass-aquarium/issues/68):** Fix one keyboard navigation behavior in the browser.

Please comment on the issue before starting so two people don’t work on the same fix. If you’ve already contributed to Reefglass, give newcomers first dibs on these three. The [contributor guide](CONTRIBUTING.md) covers the offline browser smoke test and `npm test`.

Looking for more? See the [help wanted queue](https://github.com/opethlike/reefglass-aquarium/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22) and [open pull requests](https://github.com/opethlike/reefglass-aquarium/pulls?q=is%3Apr+is%3Aopen) before choosing a task.

![A blue tang and clownfish swimming above coral in Reefglass](Reefglass%20Preview.jpg)

## Try the aquarium

- **Live in your browser**, open **[opethlike.github.io/reefglass-aquarium](https://opethlike.github.io/reefglass-aquarium/)** — select **Add animals**, search for a species, and build your reef with no account or API key.
- **Locally offline**, download and extract the source, then open `Aquarium/index.html`. Select **Add animals**, search for a species, and add it to your reef. The browser preview runs locally and needs no account or API key. The browser preview saves your tank in that browser's own storage for the current profile, not in the Mac app's `tank.json`, so the two saves are separate. It may not persist in private browsing or after you clear site data.
- **On a Mac**, build the desktop app with `./build.sh`, then run `open Reefglass.app`. This requires Xcode or its command-line tools and macOS 13 or later.
- **On iPhone or Apple TV**, open `Reefglass.xcodeproj` in Xcode and choose the iPhone or TV scheme and a simulator. [Device and remote controls](#run-on-iphone-or-apple-tv)

## Contribute

Pick a change that fits the tools you have. See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, the five-minute browser smoke test, and PR guidelines. Each issue includes a way to test the pull request.

- Looking for a first change? See the open [good first issue](https://github.com/opethlike/reefglass-aquarium/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) list.
- Want something a bit bigger? See the open [help wanted](https://github.com/opethlike/reefglass-aquarium/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22) list.

Fork the project, make a branch, and open a pull request that links the issue. Include the test command or the steps you tried.

## Inside the reef

Choose from 552 fish species and 108 invertebrates. Watch fish approach the glass, slip behind coral branches, and adjust their speed or turn above or below a neighbour. The royal gramma retreats through the cave. Shrimp, crabs, snails, sea stars and urchins move on their own patches of reef. Anemones sway in the current and giant clams open their mantles.

All 552 fish have their own head-on artwork. Watch a clown tang turn toward the glass to see its cheek stripes meet around the snout, or try a barnacle blenny for its raised eyes and branching head tufts. The facial markings follow the curved head through the turn.

Watch a flame hawkfish settle between short hops, add several blue-green chromis to see a loose shoal, or place a jawfish and a garden eel near the sand. Clownfish stay near their home coral. Tangs coast between strokes, wrasses row with their pectoral fins, and morays send a wave along the body as they leave cover. Saved residents pick up their swimming habits automatically.

A powder blue tang holds its head steady on a level pass and tilts as it climbs. Watch the pectoral fins open on the backward stroke and fold as they come forward. Near the coral, clownfish round their turns and hawkfish take shorter hops between nearby perches.

To see the reef lighting up close, add a yellow watchman goby or a peacock flounder (listed as **Assorted Flounder**). Watch the shadow narrow as the animal turns and soften as it rises off the sand. The flounder settles on its side. A dwarf moray reveals its head at the cave mouth, then backs inside. The pictured crevices and sand receive the moving shadows.

The flounder posture and moray shelter behavior draw on the [Florida Museum’s peacock flounder account](https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/peacock-flounder/) and [Georgia Aquarium’s green moray observations](https://www.georgiaaquarium.org/animal/green-moray-eel/).

The catalog uses 22 representative activity patterns and seven propulsion styles, assigned by genus with species-level exceptions. Speeds, fin beats, and individual routes are tuned for this three-metre display. The motion draws on observations of reef-fish gaits, chromis shoals, and burrow and holdfast behavior. [Reef-fish swimming study](https://link.springer.com/article/10.1007/s00338-007-0195-0) · [Blue-green chromis](https://fishesofaustralia.net.au/Home/species/329) · [Jawfish](https://www.georgiaaquarium.org/animal/yellowhead-jawfish/) · [Garden eels](https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/garden-eels) · [Seahorses](https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/big-belly-seahorse)

## Run on iPhone or Apple TV

1. Open **Reefglass.xcodeproj** on your Mac. The project includes the artwork and ocean recording. Choose **Reefglass iPhone** or **Reefglass TV** in the scheme menu at the top of Xcode.
2. Choose an iPhone or Apple TV simulator next to the scheme and press **⌘R**. If the destination offers **Get**, click it to install that simulator. The targets support iOS 16 and tvOS 16 or later.
3. To run on your own device, choose the app target under **Signing & Capabilities** and select your Apple development team. Connect and trust your iPhone, or put the Mac and Apple TV on the same network and open **Settings → Remotes and Devices → Remote App and Devices** on the TV. Pair the device in Xcode, select it as the run destination, and press **⌘R**. Follow any Developer Mode prompt. [Apple’s device pairing guide](https://developer.apple.com/documentation/xcode/managing-your-simulated-and-physical-devices-in-device-hub)

**On iPhone**, swipe across the tank in portrait, or rotate for the wide view. Tap the reef to wake the controls. **Add animals** opens the searchable collection. [Portrait preview](Apple/Previews/iPhone%20portrait.jpg) · [Landscape preview](Apple/Previews/iPhone%20landscape.jpg)

**On Apple TV**, press the center of the Siri Remote to open the controls. Choose **Animal collection** to add a resident, **Start Drifting Reef** for visitors, or **Ocean waves** for the shore recording. Press **Back** to return to watching. Each device saves its own tank. [Apple TV preview](Apple/Previews/Apple%20TV.jpg)

To repeat the touch or remote tests, select a simulator running iOS 17 or tvOS 17 or later and press **⌘U**. The included Xcode project opens directly. If you change the target definitions in `project.yml`, regenerate the project with `xcodegen generate`.

## Open on Mac

After building from source, double-click **Reefglass.app**. The universal app runs on Apple silicon and Intel Macs with macOS 13 or later. All artwork is bundled locally.

Click the **speaker** to hear small waves roll onto an Atlantic beach and recede over the sand. The quiet stereo field recording runs for 2 minutes 36 seconds before looping. Sound starts off in a new reef and the app remembers your choice. In desktop mode, use **Ocean Waves** in the fish menu.

Hover over or keyboard-focus the speaker to reveal **Ocean volume**. The slider uses a gentle volume curve and remembers its level when you mute or reopen the reef. Press **M** to toggle ocean waves while you are not editing an input or using desktop mode.

Choose **Drifting Reef** from the **My Reef** menu to watch visiting animals. It starts empty. The first fish sets off after 2–5 seconds, and more arrive roughly every 11–20 seconds until five have gathered. After that, a fish can arrive or leave about every 22–44 seconds, usually keeping five to nine on the reef. The visitor pool draws from 288 free-swimming fish up to 38 cm in adult length. They enter from the sides and join their normal routes.

One to three visitors from the 81 mobile invertebrates can use the sand bed on their own schedule. Shrimp and crabs cross the sand more quickly than grazing snails or sea stars. Attached animals such as clams and anemones can be placed in **My Reef**. In desktop mode, use **Drifting Reef** in the fish menu. Switching back brings up your own collection. Quitting while Drifting Reef is active saves its visitors and resumes their visit when you reopen it.

In **My Reef**, choose **Add animals** or press **A**. Search by common or scientific name under **Fish** or **Invertebrates**, or filter by reef compatibility. Use **Next** to browse more animals. For fish, choose **Young** or **Mature** and check the length on the card. Click the portrait or **+** to add that animal. **−** removes one matching the selected species and stage. Your reef can hold 36 fish and 16 invertebrates. Both collections save automatically to `~/Library/Application Support/Reefglass/tank.json`.

Young fish start at half adult length and grow over 12 hours of running aquarium time. Each fish grows from the moment you add it and picks up where it left off when you reopen the app. The Young collection shows the current length of your fish, or the range if you have several. Fully grown fish move into the Mature count. Previously saved juveniles start growing at their old size the first time you open this version.

Try a young kole tang to watch a golden fish darken and gradually reveal blue stripes. Young lemonpeel angelfish lose a blue-ringed flank spot, young purple tangs lose fine dark horizontal lines, and Banggai cardinalfish develop brighter body spots. Fish share a three-metre viewing width, so age and distance from the glass both affect how large each fish looks. [Size and coloration references](SIZES.md)

## Catalog and predation warnings

The expanded collection draws on the November 28, 2026 LiveAquaria marine fish, marine invertebrate and anemone listings rated **Yes** or **With Caution**. Species-level names were deduplicated, including identifiable fish synonyms in FishBase. Genus-only listings, unresolved identifications, coral and livestock packages were excluded from the import. Some original residents and additional modeled animals have no source rating. The reference is a snapshot of one supplier. [Marine fish](https://www.liveaquaria.com/collections/marine-fish) · [Marine invertebrates](https://www.liveaquaria.com/collections/marine-inverts) · [Anemones](https://www.liveaquaria.com/collections/anemones)

Adding an animal checks it against the fish and invertebrates in the saved reef. A warning names potential predators and prey, including size-dependent risks as fish grow. Choose **Cancel** or **Add anyway** in the Mac app. Both the picker and desktop menus use the same check. The rules combine recorded prey groups, aquarium husbandry accounts and approximate relative sizes. Individual behavior, feeding, shelter and unrecorded interactions can change the outcome in a real tank. [FishBase Food Items data](https://data.source.coop/cboettig/fishbase/fb/v24.07/parquet/fooditems.parquet) · [Miniatus grouper](https://www.liveaquaria.com/products/miniatus-grouper) · [Flame hawkfish](https://www.liveaquaria.com/products/flame-hawkfish) · [Harlequin shrimp](https://www.liveaquaria.com/products/harlequin-shrimp)

## Viewing modes

- **F** toggles native full screen. The controls fade when idle. Move the pointer to bring them back.
- **H** hides or restores the controls.
- **Desktop mode** places the reef behind the icons on the current display. The fish icon in the macOS menu bar has **Add Fish**, **Add Invertebrate** and **Open Aquarium Window**. Clicking the Reefglass Dock icon also brings the window back. Quit to reveal your usual wallpaper.

## Build and test

With Xcode or the Xcode Command Line Tools installed, run the following from this folder.

```sh
./build.sh
open Reefglass.app
```

For the motion, sizing, collection and portrait tests, run `node --test` from the repository root (this discovers every `Tests/*.test.js` file, including the offline portrait check). After building, run `./Tests/verify-mac.sh` to exercise the actual app in an isolated window. It checks reef cover, fish growth and coloration on both renderers, invertebrates, the collection picker, full screen, desktop menus, and quit/relaunch persistence. The script prints the location of its temporary captures, including a comparison at zero, six and twelve hours.

Reefglass uses AppKit, the system WebKit, an animated reef image and textured 3D fish. The original reef and animal artwork was generated for this project with OpenAI ImageGen. The animation, interface symbols and app icon were created for Reefglass. [Artwork and prompts](ARTWORK.md)


## License and credits

The MIT license covers the original Reefglass code. The illustrations were created for the project. [MIT license](LICENSE) · [Artwork and sound credits](ARTWORK.md)

The species lengths and prey groups draw on the July 2024 FishBase snapshot, edited by R. Froese and D. Pauly. The catalog converts some lengths to display sizes and groups prey types for the simulation. FishBase publishes its data under CC BY-NC 4.0. LiveAquaria supplied the referenced reef-compatibility classifications. The ocean recording by freezound5 is CC0. [FishBase data and terms](https://fishbase.info/) · [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) · [Length and species references](SIZES.md) · [Original wave recording](https://freesound.org/people/freezound5/sounds/575560/)
