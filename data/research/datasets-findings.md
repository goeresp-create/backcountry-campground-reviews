# Open datasets for AB/BC backcountry campgrounds: findings and ingestion notes

Checked on 2026-12-01 with live queries. Raw samples are saved under `data/raw/`. Feature counts are from the queries shown here. "AB/BC bbox" means the envelope `-139.1,48.2,-110,60` in EPSG:4326, with parks assigned by a point-in-polygon join against the Parks Canada park boundaries.

## TL;DR: where coordinates and inventory come from

| Jurisdiction | Coordinates | Inventory / attributes | Licence |
|---|---|---|---|
| National parks (Banff, Jasper, Kootenay, Yoho, Waterton, Glacier, Revelstoke, Pacific Rim, Gulf Islands) | **Parks Canada Facilities layer** (168 backcountry campground points) plus the **Accommodation layer** (243 backcountry points, some per tent pad) | Names and official codes (e.g. `Fm10`, `Jo18`). Facilities themselves come from park web pages (link-only, facts restated in our own words). | OGL-Canada |
| BC provincial parks | **OSM** (no official point data exists) | **BC Parks API**: campground names, backcountry site counts, reservation and permit flags, dates, advisories, facility descriptions | ODbL / OGL-BC |
| BC rec sites (RSTBC, Crown land) | **FTEN_REC_SITE_POINTS_SVW WFS** (1,527 sites, about 180 trail or boat access) | Structures: tent pads, bear caches, toilets, fire rings, shelters | OGL-BC |
| Alberta provincial parks / Kananaskis | **OSM** (Alberta publishes no campground point data) | albertaparks.ca per-campground pages (link-only facts) and OGL-Alberta PDF guides | ODbL / link-only |

Elevation for all of these comes from **MRDEM-30** (OGL-Canada).

---

## 1. Parks Canada (open.canada.ca, ArcGIS Online org `wCOMu5IS7YdSyPNx`)

CKAN searches returned mostly attendance and topo datasets. The useful datasets only appear with an organisation filter:
`https://open.canada.ca/data/api/action/package_search?q=campsite&fq=organization:pc`.

All of these layers carry the same disclaimer, "Data is not necessarily complete - updates will occur weekly", and are licensed under OGL-Canada 2.0.
The full list of services is at `https://services2.arcgis.com/wCOMu5IS7YdSyPNx/ArcGIS/rest/services?f=json`. Use the `*_APCA_OpenOuvert` / `*_OpenData` services. The `vw_*_V2_FGP` services are marked deprecated.

### 1a. Accommodation (dataset `74054d44-68cf-41af-8919-5f09f80dcd02`)
- REST: `https://services2.arcgis.com/wCOMu5IS7YdSyPNx/ArcGIS/rest/services/Accommodation_Hebergement_APCA_OpenOuvert/FeatureServer/0`
- GeoJSON/CSV hub downloads: `https://opendata.arcgis.com/datasets/f9e3f7af944b4d83889b285b42fcd977_0.geojson` (`.csv`, `.kml`)
- Fields: `Name_e, Nom_f, URL_e, URL_f, Site_Num_Site, Accommodation_Type`, with a coded domain: 1 Camping, 2 Group, 3 oTENTik, … **12 Backcountry camping, 13 Backcountry accommodation**. There is **no park or province field**.
- Canada-wide counts by type: 12 → 708, 13 → 10, null → 2,136, 1 → 8,472.
- Query used (maxRecordCount 2000):
  ```
  .../FeatureServer/0/query?where=Accommodation_Type IN (12,13)&outFields=*&geometry=-139.1,48.2,-110,60
     &geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outSR=4326&f=geojson
  ```
- **AB/BC result: 243 features.** By park: Jasper 85, Gulf Islands 61, Banff 37, Glacier 17, Mount Revelstoke 10, Pacific Rim 8, Elk Island 6, and 19 outside NP polygons (ACC huts, Hamber PP, …). There are about 149 unique names.
- Caveats:
  - Granularity is mixed. Jasper and Banff are one point per campground. Gulf Islands, Glacier (Sir Donald, Hermit Meadows) and Revelstoke (Eva Lake, Jade Lakes) are one point per tent pad, so group these by name.
  - Yoho, Kootenay and Waterton have no type-12 points.
  - Waterton's 248 untyped points are townsite sites.
  - Names have trailing spaces and newlines, so trim them.
- File: `data/raw/parks-canada/pc_backcountry_ab_bc.geojson` (plus `pc_backcountry_all_canada.geojson` and `pc_untyped_ab_bc.geojson`).

### 1b. Facilities – Point (dataset `3969368d-33b5-47c8-8953-f31b15d8e007`). **Best NP campground list.**
- REST: `https://services2.arcgis.com/wCOMu5IS7YdSyPNx/arcgis/rest/services/Facilities_Installations_Point_OpenData/FeatureServer/0`
- Fields: `Name_e, Nom_f, Label_e (often the official code), Etiquette_f, Facility_Type_Installation, URL_e, URL_f`
- Filter: `where=Facility_Type_Installation=3000` ("Backcountry camping / shelter area"). Also consider 3001, "Winter warming hut".
- **AB/BC result: 168 campground-level points.** Jasper 83, Banff 52, Gulf Islands 9, Waterton 9, Kootenay 6, Yoho 6, other 3. This layer covers Yoho, Kootenay and Waterton, which the Accommodation layer misses. It does **not** include Glacier, Revelstoke or Pacific Rim (West Coast Trail), so take those from 1a.
- File: `data/raw/parks-canada/pc_facilities_backcountry_ab_bc.geojson`

### 1c. Facilities Components (dataset `78af8288-d785-49e6-8773-e21a707d14ca`)
- REST: `https://services2.arcgis.com/wCOMu5IS7YdSyPNx/ArcGIS/rest/services/Facilities_Components_APCA_OpenOuvert/FeatureServer/0`
- Useful codes: 1007 Outhouse, 1016 Food lockers, 3008 Bear pole, 1024 Campfire, 1004 Overnight shelter, 1015 Drinking water, 1001 Picnic table.
- AB/BC: 474 points (Banff 328, Kootenay 69, Yoho 31, …). These are **mostly frontcountry**, with only 4 bear poles.
- Use: a proximity join within about 300 m of a campground point gives corroborating `reported` evidence for lockers or privies. Absence of a point must **not** be read as absence of the facility.

### 1d. Trails APCA (dataset `64a90e8d-5bc0-4027-8645-b5881b4068d4`)
- Current layer: `.../Trails_Sentiers_APCA_Temporary_Temporaire_APCA_OpenOuvert/FeatureServer/0`. The deprecated FGP view has 1,349 lines.
- The ArcGIS org also exposes `Trails_Sentiers_TIMS_SGIS_ln_vw` (1,448 sections, with ParkEn, difficulty and status). It is **not listed on open.canada.ca**, so confirm its licence before using it.

### 1e. Park boundaries
- `https://services2.arcgis.com/wCOMu5IS7YdSyPNx/ArcGIS/rest/services/PCA_Boundaries_NP/FeatureServer/8` (layer **8**). Fields: `parkname_e, Abb_E, EN_Short_Slug`.
- Use `maxAllowableOffset=0.002&outSR=4326&f=geojson` for light polygons when assigning parks.
- File: `data/raw/parks-canada/pc_np_boundaries_ab_bc.geojson`

**Adapter plan (Parks Canada):**
1. Union 1b (type 3000) with 1a (types 12/13), grouping 1a by `Name_e` where points are per pad.
2. Normalise names and codes.
3. Dedupe by code or name within about 500 m.
4. Assign the park by point-in-polygon against 1e.
5. Set `coordSource` to the REST URL plus OBJECTID and `coordConfidence=high`.

Estimated NP backcountry campgrounds in AB/BC after dedupe: about 200 (needs verification against park lists).

---

## 2. BC Parks API (OGL-BC)

- Base URL `https://bcparks.api.gov.bc.ca/api`. Built on Strapi v5. No key is needed. Rate limit is 100 requests/min (from response headers). Use `curl -g` because of the `[ ]` in filter syntax.
- OpenAPI spec: `https://raw.githubusercontent.com/bcgov/bcparks.ca/main/infrastructure/kong/public-documentation.json`. GraphQL: `https://bcparks.api.gov.bc.ca/graphql`.
- Licence: BC Data Catalogue record `bc-parks-data-api-access` says OGL-BC.
- Key query:
  ```
  /park-features?filters[parkFeatureType][parkFeatureType][$eq]=Backcountry&filters[isActive][$eq]=true
     &populate[protectedArea][fields][0]=protectedAreaName&populate[protectedArea][fields][1]=orcs
     &populate[parkArea][fields][0]=parkAreaName&pagination[limit]=200
  ```
- Feature types: Backcountry (id 2), Wilderness camping (18), Marine-accessible camping (10), Walk-in camping (17), Hut (9), Shelter (15), Winter camping (19).
- Counts:
  - Backcountry: 71 total, 50 active across 29 parks.
  - Marine-accessible: 45 (42 active).
  - Walk-in: 14.
  - Wilderness: 6.
  - Huts: 6.
  - Shelters: 3.
- The `parkArea` relation gives campground names, e.g. Garibaldi Lake Campground (50 sites), Elfin Lakes (35), Magog Lake (40), Helm Creek (30), Wedgemount (20), Kokanee Glacier Backcountry (24). Some entries are whole areas rather than campgrounds, e.g. "Monashee Backcountry" with `*` sites.
- Fields: `backcountrySites`, `hasBackcountryReservations`, `hasBackcountryPermits`, `isOpen`, `offSeasonUse`, `reservationNote`. Related endpoints: `/park-dates`, `/public-advisories`, `/fire-ban-prohibitions`, `/park-facilities` (HTML text per facility type such as "Pit or flush toilets", "Campfires", "Drinking water"; 1,873 records), and `/park-photos` (1,764; has a photographer field).
- **There are no campground coordinates.** `protected-areas` only has the park centroid (`latitude/longitude`). Match to OSM nodes by name within the park polygon, using the ORCS join to the boundary layer `WHSE_TANTALIS.TA_PARK_ECORES_PA_SVW`.
- Files: `data/raw/bc-parks/park_features_*.json`

## 3. BC Recreation Sites (RSTBC), OGL-BC

- WFS (verified working, 1,527 features):
  ```
  https://openmaps.gov.bc.ca/geo/pub/wfs?service=WFS&version=2.0.0&request=GetFeature
    &typeName=pub:WHSE_FOREST_TENURE.FTEN_REC_SITE_POINTS_SVW&outputFormat=application/json
    &srsName=EPSG:4326&count=10000&propertyName=<explicit list, see below>
  ```
- **Always pass an explicit `propertyName` list that excludes `OPERATOR_LEGAL_FIRST_NAME`, `OPERATOR_CLIENT_NAME` and `OPERATOR_*_PHONE`.** These are personal data.
- Useful fields:
  - `FOREST_FILE_ID` (REC id; deep-link to sitesandtrailsbc.ca)
  - `PROJECT_NAME`
  - `NUM_CAMP_SITES`
  - `ACCESS_DESC1-3` / `SUB_ACCESS_DESC1-3`. Filter on "Trail (…hiking)" (127) or "Boat-in" (61) to get about 180 non-road sites.
  - `STRUCTURE_DESC1-10`. Values include "Tent Pad", "Bear Cache", "Toilet - Wood", "Fire Ring", "Shelter (Cabins, Warming Huts)" and "Table - Log". These map directly to our `facts`.
  - `CLOSURE_DESCRIPTION`
- Catalogue: `recreation-sites-subset-information-purposes-only` (OGL-BC). Other RSTBC layers (status points, trails) are "Access Only" and **not open**.
- File: `data/raw/bc-rstbc/rec_site_points.geojson` (operator fields excluded).

## 4. Alberta (open.alberta.ca, OGL-Alberta)

- The CKAN API (`https://open.alberta.ca/api/3/action/package_search?q=...&fq=type:opendata`) has **no campground or backcountry campsite point dataset**. "Campground" returns 0 open-data records. Only PDF park and campground guides appear (type `publications`, mostly OGL-Alberta).
- Useful:
  - Parks and Protected Areas of Alberta: `https://geospatial.alberta.ca/titan/rest/services/boundary/parks_protected_areas_alberta/FeatureServer`.
  - Designated and Provincial Trails: `https://geospatial.alberta.ca/mimas/rest/services/recreation/alberta_designated_and_provincial_trails/FeatureServer`.
- "Facility Points" (`titan/.../utility/access_utility/MapServer`) holds industrial and utility features, so it is not relevant.
- Kananaskis backcountry campground facts are only on albertaparks.ca pages (link-only). **Coordinates must come from OSM.**

## 5. OpenStreetMap (ODbL)

- Query (run on `overpass.kumi.systems`; `overpass-api.de` refused the connection that day). Data timestamp was 2026-07-24:
  ```
  [out:json][timeout:180];
  (area["ISO3166-2"="CA-BC"][admin_level=4];area["ISO3166-2"="CA-AB"][admin_level=4];)->.p;
  (nwr["tourism"="camp_site"](area.p);nwr["tourism"="camp_pitch"](area.p);
   nwr["amenity"="bear_box"](area.p);nwr["amenity"="food_storage"](area.p););
  out center tags;
  ```
- Result: 13,066 elements. Split by a point-in-polygon test against a simplified Alberta boundary:

  | | AB | BC |
  |---|---|---|
  | `tourism=camp_site` | 1,214 | 2,867 |
  | `backcountry=yes` | **183** | **597** |
  | `backcountry=yes` or `camp_site=basic` | 279 | 624 |
  | `amenity=bear_box` | 5 | 39 |
  | `camp_pitch` | 4,823 | 4,118 |

- Attribute tags on BC backcountry sites:

  | Tag | BC count |
  |---|---|
  | `website` | 402 |
  | `fee` | 328 |
  | `toilets` | 117 |
  | `capacity:tents` | 110 |
  | `openfire` | 52 |
  | `drinking_water` | 43 |

  AB backcountry sites carry fewer tags, e.g. `toilets` 26, `toilets:disposal` 13. **`bear_box` tags on campsites are almost absent**, and food storage is mostly unmapped, which is one of our opportunities.
- For production, use Geofabrik extracts (`https://download.geofabrik.de/north-america/canada/alberta-latest.osm.pbf`, `british-columbia-latest.osm.pbf`) with osmium tag filters instead of Overpass.
- `backcountry=yes` includes some RSTBC and random sites. To keep only *designated* campgrounds, filter to points inside park or rec-site polygons, or points matched to an official record.
- ODbL: show "© OpenStreetMap contributors" with a link wherever the data appears. If a public database mixes OSM coordinates with our own data, that database has share-alike obligations, so store OSM-derived coordinates in a separate table or layer.
- Files: `data/raw/osm/osm_campsites_ab_bc.json` and `alberta_boundary_simplified.geojson` (from Nominatim, ODbL).

## 6. Elevation

- **MRDEM-30** (successor to CDEM, OGL-Canada): COG VRT `https://canelevation-dem.s3.ca-central-1.amazonaws.com/mrdem-30/mrdem-30-dtm.vrt`. Sample points with `gdallocationinfo -wgs84 /vsicurl/<vrt> lon lat`, or with rasterio. STAC: `https://datacube.services.geo.ca/stac/api/search?collections=mrdem-30`.
- **HRDEM** lidar (1–2 m) is patchy. STAC collection `hrdem-lidar`.

## 7. Recommended ingestion order

1. Parks Canada 1b + 1a gives the NP campground backbone with high-confidence coordinates and codes.
2. BC Parks API gives the provincial campground list with site counts and reservation flags; coordinates come from an OSM match.
3. RSTBC WFS gives trail and boat-access rec sites with structure lists.
4. OSM fills Alberta provincial parks and Kananaskis, and fills gaps elsewhere. Mark as `coordConfidence=medium` unless corroborated.
5. MRDEM supplies elevation for every point.
6. Facility facts come from official pages, recorded as short facts in our own words with the URL.
