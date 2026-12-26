# Back on the road

> **How do you keep delivery scooters running?** Ten spare scooters for 1,000 riders cut the lost hours by 60%.

A delivery rider rents an electric scooter. It stops in the middle of a shift. How long until the rider can earn again? This project runs a repair hub for 1,000 riders in 3D and compares four ways to run it.

**[Open the hub](https://harshpaswanpro.github.io/back-on-the-road/)**

![A scooter repair garage on a sunny morning](assets/hub.jpg)

**Run the hub for one morning.** Ten riders come through the gate with a broken scooter, and you have two spares. Give one, or ask the rider to wait. At the end the page tries all 1,024 ways and shows the best one. Then compare four ways to run a hub for 1,000 riders.

![A rider arrives and you decide who gets a spare](assets/play.jpg)
![The yard under each way of working](assets/compare.jpg)

## Why I made it

I read the 164 critical Google Play reviews (1 to 3 stars, 2026) that I could load for a scooter rental app used by delivery riders in India:

- 43 of them (about 1 in 4) describe a scooter that stopped, was faulty, or took long to repair. Some riders write that they waited two or three hours at a hub.
- About 38 are about deposits, refunds and extra charges, which this project does not cover.
- 12 say no charged battery was available.

I sorted them by the opening lines of each review, so another reader may count differently. Google chose which reviews to show. The same app also has many five-star reviews, so these are not shares of all riders.

## What it found

Average of eight simulated runs, with 3 technicians and 10 spare scooters:

| How the hub works | Earning hours lost a day | Stops on the road a day |
|---|---|---|
| Repair in order, rider waits | 127 | 26 |
| Quick repairs first | 123 | 26 |
| Hand over a spare, repair later | 51 | 26 |
| Spare, and call in risky scooters early | 37 | 20 |

- **A few spares do most of the work.** Ten spares are 1% of the fleet and cut lost hours by 60%. Going from 10 to 20 adds almost nothing.
- **Changing the repair order hardly helps,** because the rider still waits.
- **Calling worn scooters in early prevents about 1 stop in 4.** The score cannot see punctures coming.
- **Spares do not fix a short team.** With 2 technicians instead of 3, repairs pile up, the spares run out, and riders still lose 267 hours a day. Calling in early brings that down to 42, because an early repair is shorter than a breakdown repair.

![Lost earning hours against spare scooters](assets/spares.png)

## How it works

- `src/hub/model.py` simulates 60 days, scooter by scooter. Faults become likelier as parts wear. A stopped scooter takes 40 minutes to 2 hours to reach the hub, which is closed at night. One fault in eight waits two days for a part.
- The score is a logistic regression on two noisy signals from each scooter. It learned from a separate run which scooters stop with a fault in the next four days.
- Every rule meets the same luck: the same scooter on the same day draws the same random numbers.
- `web/morning.js` is the small game: 10 riders, 2 lifts, 2 spares.
- `web/` runs the same model in the browser. A test checks that it matches Python.

```
pip install -e ".[dev]"
python -m hub          # writes reports/, assets/spares.png and web/data.json
pytest -q
npm install && npm run build
```

## Limits

Every scooter, fault, signal and time is made up (`config.yml`). I had no company data, so the numbers compare ways to run a hub and do not forecast savings. The model leaves out the cost of buying spares, damage checks at handover, and riders who live far from the hub. A real trial would start at one hub, with a few spares, and count how long riders are off the road.

A practice project by Harsh Paswan. Not connected to any company.

**[See all my projects](https://harshpaswanpro.github.io/)** in one room.
