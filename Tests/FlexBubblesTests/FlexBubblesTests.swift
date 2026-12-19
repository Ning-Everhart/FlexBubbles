import XCTest
@testable import FlexBubbles

final class FlexBubblesTests: XCTestCase {
    func testWebJSONCompatibilityAndRoundTrip() throws {
        let webExportedJSON = """
        {
          "version": 1,
          "id": "mochi-kitty-fish",
          "name": "粉萌喵吃鱼",
          "pack": "mochi-kitty",
          "silhouette": {
            "shape": "cat",
            "cornerRadius": 17,
            "curvature": 0.1,
            "earSize": 15,
            "innerEar": true,
            "innerEarColor": "#F9D6E2",
            "whiskers": true,
            "tail": "none"
          },
          "fill": {
            "enabled": true,
            "style": "blush",
            "color": "#FFF4F7",
            "secondaryColor": "#FDE0EA",
            "opacity": 0.95
          },
          "border": {
            "enabled": true,
            "color": "#C8A6B2",
            "secondaryColor": "#E8C3D0",
            "opacity": 0.95,
            "width": 2.2,
            "continuity": "breathing",
            "doubleLine": false,
            "wobble": 0.15
          },
          "text": {
            "color": "#785E68",
            "padding": { "top": 13, "bottom": 13, "leading": 18, "trailing": 18 }
          },
          "charms": {
            "topLeft": "sleeping-kitty",
            "topRight": "ribbon-ear",
            "bottomLeft": "kaomoji-puff",
            "bottomRight": "mini-fish",
            "accentScatter": "paws"
          }
        }
        """
        let decoded = try FlexBubbleRecipe.fromJSON(webExportedJSON)
        XCTAssertEqual(decoded.silhouette.shape, .cat)
        XCTAssertEqual(decoded.border.continuity, .breathing)
        XCTAssertEqual(decoded.charms.topLeft, "sleeping-kitty")

        let reEncoded = try decoded.toJSON()
        let roundTripped = try FlexBubbleRecipe.fromJSON(reEncoded)
        XCTAssertEqual(decoded, roundTripped)
    }

    func testCharmRemovalRestoresCompleteEarsAndAllShapesGenerateValidPaths() {
        let rectSmall = CGRect(x: 24, y: 24, width: 44, height: 36)
        let rectTall  = CGRect(x: 24, y: 24, width: 280, height: 240)

        // When sleeping-kitty is on top-left, left ear is occluded (1 inner ear remains);
        // when removed ("none"), BOTH inner ears and full cat contour are restored!
        let withSleepingKitty = FlexBubbleGeometry.build(
            in: rectTall,
            recipe: .mochiKittyFish,
            occludeLeftEar: true,
            occludeRightEar: false,
            isSender: false
        )
        XCTAssertEqual(withSleepingKitty.innerEars.count, 1)

        let withoutCharms = FlexBubbleGeometry.build(
            in: rectTall,
            recipe: .mochiKittyFish,
            occludeLeftEar: false,
            occludeRightEar: false,
            isSender: false
        )
        XCTAssertEqual(withoutCharms.innerEars.count, 2)
        XCTAssertEqual(withoutCharms.whiskers.count, 4)

        // Verify all 7 silhouettes produce finite, non-empty paths across tiny ("?") and tall multi-line sizes
        for shape in FlexBubbleRecipe.ShapeKind.allCases {
            var r = FlexBubbleRecipe.pinkBrownStarCat
            r.silhouette.shape = shape
            for rect in [rectSmall, rectTall] {
                let g = FlexBubbleGeometry.build(in: rect, recipe: r, occludeLeftEar: false, occludeRightEar: false, isSender: true)
                XCTAssertFalse(g.fillPath.isEmpty, "Shape \(shape) fillPath must not be empty")
                XCTAssertFalse(g.strokePaths.isEmpty, "Shape \(shape) strokePaths must not be empty")
                let bb = g.fillPath.boundingRect
                XCTAssertTrue(bb.width.isFinite && bb.height.isFinite && bb.width > 0 && bb.height > 0)
            }
        }
    }

    func testBorderlessJellyPresetsAndFourCornerCharms() throws {
        let borderlessPresets: [FlexBubbleRecipe] = [
            .peachJellyBorderless,
            .mintCloudBorderless,
            .taroBunnyBorderless,
            .velvetNightBorderless
        ]
        for preset in borderlessPresets {
            XCTAssertFalse(preset.border.enabled)
            XCTAssertTrue(preset.fill.enabled)
            XCTAssertEqual(preset.fill.softShadow, true)
            XCTAssertNotEqual(preset.charms.topLeft, "none")
            XCTAssertNotEqual(preset.charms.topRight, "none")
            XCTAssertNotEqual(preset.charms.bottomLeft, "none")
            XCTAssertNotEqual(preset.charms.bottomRight, "none")

            let json = try preset.toJSON()
            let decoded = try FlexBubbleRecipe.fromJSON(json)
            XCTAssertEqual(preset, decoded)
        }
        XCTAssertEqual(FlexBubbleRecipe.builtInPresets.count, 12)
    }
}
