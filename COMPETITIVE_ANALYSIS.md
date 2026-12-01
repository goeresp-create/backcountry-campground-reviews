# Competitive analysis: backcountry campground directories (AB + BC focus)

Researched 2026-12-01 by fetching each product's own site where reachable and running web searches. "Verified" means the claim was checked against the product's own page during this pass. Everything else is general product knowledge and is marked *(unverified)*.

## Products reviewed

**CampScope** (campscope.app; campscope.com is a parked domain). Verified. A comparison tool for public campgrounds in the US, Canada and Korea. Its Canada index lists 876 campgrounds: AB 151, BC 227, Parks Canada 469. It has a "Backcountry" stay-type filter, and at least some Jasper backcountry campgrounds (for example Waterfalls) have profiles that link the official trail map and PDF. Each profile holds site count, stay type, a generic amenities list, coordinates, official links, and Google/Yelp search links in place of reviews. It reports only 94 campground-specific photos against 782 "photo gaps". It has no firsthand reports, no structured food-storage or tent-pad data, and no multi-day planning. **This is the closest structural competitor, but it is broad and thin. Its own "photo gap" metric shows the weakness we can exploit.**

**BC Parks map / "Explorer"**. No product called "BC Parks Explorer" could be found. The official tools are bcparks.ca park pages, the BC Parks map and Advanced map, and camping.bcparks.ca for reservations and backcountry permit registration. Park pages describe each backcountry campground in prose (pads, food caches, toilets) and link PDF maps. There are no user reports, few photos per campground, and no cross-park comparison. The underlying data is published through the BC Parks API (see sources.json).

**Algonquin & Beyond** (algonquinbeyond.com). Verified. A paid membership site with 1,000+ backcountry and 1,300+ frontcountry campsite reports for Algonquin and Killarney (Ontario). Each report has several dated photos and a written description, and the site deliberately gives no ratings. It has map tools ("SiteScout", lake and trip reports) and pays contributors for submitted reports. **This is the proof that people will pay for deep, photo-documented per-site reports. It has no AB/BC coverage.**

**All of Algonquin** (allofalgonquin.com). Verified. A single-author blog with about 315 narrative campsite reviews and 60+ trip reports, all in Algonquin. The reviews are narrative with no structured fields. There are no user submissions and the content is free. No AB/BC coverage.

**AllTrails**. Built around trails. Reviews and photos sit on trail pages, not campground pages. AllTrails Peak (2026) adds custom multi-day routes with waypoints and campsites *(verified via press page)*. There are no campground profiles and no infrastructure data. Strong AB/BC trail coverage.

**The Dyrt**. A US-centric campground directory with reviews and photos, PRO map layers (public land, cell coverage, offline) *(verified)*, and a dispersed-camping focus. Some Canadian listings exist. Searches surfaced no listings for core Banff backcountry campgrounds such as Egypt Lake. Data is drive-in oriented with no structured backcountry facilities.

**iOverlander**. Verified. Crowdsourced data for vehicle-based travellers: about 250k places in 190 countries and 1M+ check-ins. The categories suit vehicles, not hike-in campgrounds. Its site states no data licence. Not a backcountry tool.

**Campendium** *(unverified)*. Aimed at RVs and vans, mostly in the US, with reviews, cell signal and price data. Negligible backcountry coverage.

**Hipcamp**. A booking marketplace for mostly private land. Its Banff page lists nearby private and front-country stays. It has a partnership with AllTrails (2025). It has no designated backcountry campground data.

**Gaia GPS** *(unverified)*. A map and navigation app with layers (USFS, Parks Canada overlays and OSM POIs) and route planning. Campgrounds are map POIs only, with no profiles, photos or facility details.

**Parks Canada Reservation Service** (reservation.pc.gc.ca). Books Banff, Jasper, Kootenay, Yoho, Waterton, Glacier/Revelstoke and Pacific Rim backcountry campgrounds, and shows site counts and availability. Park pages carry prose or PDF facility notes (food lockers or poles, privies). Photos are few or absent and there are no reports. This is the authoritative inventory.

**Alberta Parks** (albertaparks.ca / reserve.albertaparks.ca). Verified. Each Kananaskis backcountry campground has its own page with a short facility paragraph (pad count, pit toilets, food lockers, firepits and firewood, fire bans), for example Point, Forks, Turbine Canyon and Elbow Lake. Photos are minimal, there are no user reports, and there is no open dataset of campground points.

**ClubTread** (clubtread.com). An old BC hiking forum. Trip reports are rich but unstructured and hard to search, and much of the activity has moved elsewhere. This is a source to link to, not a competitor.

**Also found:**
- **BC Trail Tracker (FMCBC, mountainclubs.org).** Verified. A volunteer form for "backcountry campground reports" that collects tent pads, food storage, toilets, fire rings, water and photos. It is used to build a restoration inventory, not a public directory. This is a potential data partner.
- **Trailforks.** Has "Camping" POIs.
- **Backroad Mapbooks BRMB app.** Has 18.5k camping POIs across Canada (paid).
- **Personal blogs and guide sites.** 10adventures, Happiest Outdoors, Hike Bike Travel, The Banff Blog and others publish strong per-trip content, but none has per-campground structured data.

## Feature matrix

Legend: Y = yes; P = partial; N = no. "Bear storage" means structured food-storage data.

| Product | Per-campground backcountry profile | Infrastructure photos | Bear storage | Cooking/fire | Tent pads | Firsthand reports | Multi-day planning | AB/BC coverage |
|---|---|---|---|---|---|---|---|---|
| CampScope | P (thin) | N (1 official photo, mostly gaps) | N | P (generic amenities) | N | N | N | Y (broad) |
| BC Parks official | P (prose) | N | P (prose) | P | P | N | N | BC only |
| Parks Canada + reservations | P (prose/PDF) | N | P | P | P (counts) | N | P (itinerary booking) | NP only |
| Alberta Parks | P (prose per campground) | N | P | P | P (counts) | N | N | AB only |
| Algonquin & Beyond | Y | Y | P | P | P | Y | P | N (Ontario) |
| All of Algonquin | Y (narrative) | P | N | N | N | Y (single author) | N | N |
| AllTrails | N | N | N | N | N | Y (trail-level) | Y (Peak) | Y (trails) |
| The Dyrt / Campendium / Hipcamp | N (drive-in focus) | P (user photos) | N | P | N | Y | N | P |
| iOverlander | N | N | N | N | N | Y | N | P |
| Gaia GPS | N | N | N | N | N | N | Y | Y (map) |
| ClubTread / blogs | N (unstructured) | P | N | N | N | Y | N | Y |
| BC Trail Tracker | P (internal survey) | P | Y (survey field) | P | Y | Y | N | BC (SW) |

## Differentiation opportunities

1. **Structured, sourced infrastructure facts for every designated campground.** No product with AB/BC coverage has structured fields for food storage (lockers, poles, cables), cooking area and fire rules, pad type, toilet type, or water source, each with a status (confirmed, reported, unknown) and a source link. CampScope comes closest and still offers only generic amenities. Official pages hold this information as prose scattered across three agencies.
2. **Real infrastructure photos.** A campground's page should show its pads, lockers, privy and cooking area. CampScope reports 782 photo gaps out of 876 listings, and official pages have almost no per-campground photos. Algonquin & Beyond shows that people will pay for this in Ontario, but nobody does it for the Rockies or the Coast Mountains.
3. **One cross-agency inventory with multi-day planning.** Parks Canada, BC Parks, Alberta Parks/Kananaskis and RSTBC each run separate systems. A single map that is unified, deduplicated and has coordinates would let users chain campgrounds into itineraries, for example Rockwall, Skyline, Egypt Lake to Sunshine, or Assiniboine via Banff or Kananaskis. Each leg would show distance and elevation between campgrounds (from the open MRDEM elevation model) and link to the right booking system. No competitor does this for AB/BC.

Secondary opportunities:
- Dated firsthand observations, such as "lockers full in August" or "pads are wood chips".
- Data-freshness indicators.
- A partnership with FMCBC's BC Trail Tracker for condition reports.
