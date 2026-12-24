---
title: "Binna"
description: "An open-source native landscape iPhone dashboard for Tesla owners."
tags: ["SwiftUI", "iOS", "Tesla"]
github: "https://github.com/lewismessthecode/binna-ios"
demo: "https://binna-waitlist.apps.grok.bot"
order: 2
featuredOrder: 2
image: "/projects/binna.webp"
year: 2026
status: "Waitlist"
role: "Creator"
highlights:
  - "Native SwiftUI landscape dashboard that turns a mounted iPhone into a wireless Tesla display."
  - "Phone GPS supplies speed, with no OBD adapter or extra wiring."
  - "Classic Rainbow Road visualization with real-time speed, gear, and power."
  - "MIT licensed, with a waitlist for TestFlight and App Store access."
media:
  - src: "/projects/binna.webp"
    alt: "Binna dashboard showing speed, gear, power, and a vehicle on a colored road"
    kind: image
---

## Problem

A mounted iPhone in a Tesla Model 3 or Model Y can show driving data, but a useful dashboard has to stay readable in landscape, work without extra hardware, and avoid inventing numbers when a speed reading is missing.

## Decisions

- Build a native SwiftUI app for iOS 17 or later, designed for a mounted, unlocked iPhone.
- Use phone GPS for speed so the first path needs no OBD adapter, extra wiring, or vehicle pairing.
- Keep Tesla Bluetooth telemetry experimental. Pairing stores the VIN in local preferences and the key in the device Keychain; those values are not sent to a Binna server.
- Show a missing speed as two dashes, never as zero or as a simulated reading. Demo mode labels simulated speed and never changes the selected live source.
- Disable gallery, settings, and vertical browsing when motion is detected. Drivers should change dashboards only while parked and should always use the vehicle speedometer.

## Architecture

Binna is an independent iOS app, not a Tesla product. Live sessions restore the last dashboard when a fresh speed reading is available. If the signal drops, the selected dashboard stays in place until a valid reading returns.

The catalog registers more than ten dashboard instruments on a shared landscape panel. Slipstream is an illustration, not live lanes, navigation, or a safety system. Horizon is a landscape. Warp and Windtunnel follow current speed, stay still when parked or without a valid reading, and respect Reduce Motion and Low Power Mode.

Shortcuts can open the selected dashboard when the phone connects to the car's audio Bluetooth. Live Activities and lock-screen support are deferred.

## Results

- Open-sourced the SwiftUI app under the MIT license at [github.com/lewismessthecode/binna-ios](https://github.com/lewismessthecode/binna-ios).
- Published a waitlist for TestFlight and App Store access at [binna-waitlist.apps.grok.bot](https://binna-waitlist.apps.grok.bot).
- The README includes a dashboard hero, a demo of vehicle switching, and one real-car night photo.

## Next

Add a dynamic recording of the live dashboard. TestFlight and App Store distribution still go through the waitlist.
