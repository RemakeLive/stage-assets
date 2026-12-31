# Hanami seasonal calendar

Use [phenology.mjs](../../scripts/hanami/phenology.mjs) to animate a mature, temperate lowland Japanese grove. Each sample is independent. Scrub backward, seek to a date or render frames in any order.

```js
import {phenology} from './scripts/hanami/phenology.mjs'

const climate = {latitude: 35.68, warmth: 0, shift: 0}
const bloom = phenology('sakura', 89, climate)     // 31 March
const drift = phenology('sakura', 94.5, climate)   // 5 April at noon
const oak = phenology('oak', 286, climate, 17)     // stable tree seed
const pine = phenology('pine', 118, climate, 42)
```

Day zero is 1 January. Day 365 repeats day zero. Negative and fractional days work. For a looping clip, sample days from 0 up to **excluding** 365. Map leap years into this 365-day cycle before calling the function.

## Reading the signals

All twelve outputs are smooth weights from 0 to 1. They can overlap. A weight of 1 means maximum visual emphasis for that channel.

| Signal | Render use |
| --- | --- |
| `buds`, `flowers` | Swelling buds, open cherry flowers or small oak catkins. Oak catkins peak at 0.32. |
| `leaves`, `fresh`, `autumn` | Canopy density, young foliage tint and autumn tint. Pine retains at least 0.86 canopy density and stays green. |
| `fruit`, `cones`, `pollen` | Visible oak acorns, ripening pine seed cones and spring male pollen cones, respectively. |
| `fall`, `petals` | Leaf or needle release and cherry petal release. Apply to emission rates. |
| `litter` | Ground cover from leaf or needle fall, peaking in winter and declining into summer. |
| `snow` | Shared frost potential, peaking at 0.34 in the reference winter. Actual snowfall needs a separate weather cue. |

The visual calendar below uses seed 0 and default climate. Dates are scene cues. Only the Tokyo full bloom anchor is a climatological normal.

| Tree | Spring | Later in the year |
| --- | --- | --- |
| Yoshino cherry, *Prunus × yedoensis* ‘Somei-yoshino’ | Full bloom starts day 89. Petal flight peaks day 94 while leaves emerge. | Strong colour from day 318, peak leaf flight day 327. No fruit in this isolated clonal planting. |
| Konara oak, *Quercus serrata* | Catkins peak days 108–110 during leaf expansion. | Acorns most visible days 286–293, strong colour from day 329, peak leaf flight day 341. |
| Japanese red pine, *Pinus densiflora* | Pollen cones peak days 115–122, new needle tint days 131–139. | Last year's cone cohort ripens, most visible days 280–305. Old needle release peaks days 307–314. |

## Adjusting a shot

- Set `shift` in days to move the whole calendar. Positive values delay all events. For example, `shift: 10` moves reference full bloom to day 99.
- `warmth` is a temperature anomaly in °C. Each positive degree advances spring by 3.3 days and delays autumn by 2.6 days. Try −4 to +4.
- `latitude` is degrees north. Each degree north of 35.68 delays spring by 2.3 days and advances autumn by 1.5 days. Latitude influence stops beyond ±10° from the reference. Combined offsets are limited to ±18 spring days and ±14 autumn days.
- Give each tree a stable integer seed. Seed zero leaves the calendar unchanged. Other seeds vary timing by up to 1.5 days for clonal cherries and 3 days for oak and pine. Frost uses the shared climate.

The offsets, colour windows, amplitudes and cubic ramps are artistic approximations. Real timing varies with site, elevation, winter chilling, spring forcing, rainfall and wind. The calendar assumes the same annual cycle each year and does not track individual cones over multiple years, predict a bloom date or simulate measured litter mass.

## Evidence behind the reference grove

- The [Japan Meteorological Agency's Tokyo report](https://www.data.jma.go.jp/tokyo/shosai/news/pdf/2026/sakuramankai2026.pdf) gives 31 March as the 1991–2020 full bloom normal for Somei-yoshino at Yasukuni. Actual full bloom in 2026 was 28 March. [Hirosaki Park](https://www.hirosakipark.or.jp/hirosakipark/record.html) describes petal showers a few days after full bloom, weather permitting. We use that relative sequence only. [Tokyo's Inokashira Park](https://www.kensetsu.metro.tokyo.lg.jp/ja/jimusho/seibuk/inokashira_old/siki) describes cherry among the trees colouring from mid-November to mid-December.
- [Tsuruta, Wang and Mukai (2012)](https://doi.org/10.2503/hrj.11.321) document self-incompatibility and cross-pollination in Somei-yoshino. Compatible nearby cherries can enable fruit set. This scene assumes none.
- [Osaka Museum of Natural History](https://www2.omnh.jp/learning/bot/donguri/konara/index.html) describes konara flowering with unfolding leaves in mid to late April and acorns maturing around October of the same year. [Funabashi Andersen Park](https://www.park-funabashi.or.jp/and/tree/T-057.html) illustrates both stages in southern Kanto. [Tokyo Metropolitan Park Association](https://www.tokyo-park.or.jp/special/tama/understand/plant/winter.html) describes variable konara colours and a late November to early December viewing window in the Tama Hills.
- [Japan's Forestry Agency](https://www.rinya.maff.go.jp/kinki/siga/mori-enjoy/okusimasyokubutu/akamatu.html) places red pine male cones near the base of new shoots in April–May and seed cone maturity in the **following** autumn. The two channels represent different cohorts.
- [Matsumoto and Niijima, Forestry and Forest Products Research Institute, Bulletin 364, p. 56](https://www.ffpri.go.jp/pubs/bulletin/351/documents/364-2.pdf#page=6) report a November needle-fall peak and 76% of red pine annual needle litter in September–December, with 85% of konara leaf litter in November–December at the studied stands. These site observations guide the sequence.

Run `node --test scripts/hanami/phenology.test.mjs` from the repository root to check continuity, ranges, species separation and timing controls.
