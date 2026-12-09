# 0002: The simulator is the reference for the data contract

## Decision

The repository keeps a simulator, `src/data/simulator.ts`. It implements the same `ExposureSource` interface as the live source. The screen shows only the live stack by default.

## Reason

The simulator defined the data contract before the Confluent stack existed. One suite of contract tests runs against the simulator and the live source. If the two sources differ, a test fails.

The simulator also lets a contributor see the screen with no account, through `?source=simulator`.

The screen does not change to the simulator when a live call fails. A substitute that looks the same but is not real is a false claim to a technical viewer. The screen keeps the last live snapshot and states its age.

## Effects

- Each served figure must be available from both sources. A change to the live schema needs the same change in the simulator.
- Before mode is a fixed script, `src/data/before.ts`, applied to the live snapshot. The six legacy systems and the nightly copy do not exist, so the script gives fixed values for them. The true figure in Before mode is the live figure.
- Each snapshot names its origin, so the screen cannot report the wrong source.
