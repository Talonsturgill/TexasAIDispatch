import type React from 'react';
import type {FilmRenderProps} from '../modern/types';
import {SampleFilm} from './episodes/sample/SampleFilm';
import {EmptySeatFilm} from './episodes/2026-11-11/EmptySeatFilm';
import {BrushHidesFilm} from './episodes/2026-11-12/BrushHidesFilm';
import {BrushHidesV2} from './episodes/sample-v2/BrushHidesV2';
import {RegionsGallery} from './episodes/sample-v2/RegionsGallery';
import {CastGallery} from './episodes/sample-v2/CastGallery';
import {MachineGallery} from './episodes/sample-v2/MachineGallery';
import {PropsGallery} from './episodes/sample-v2/PropsGallery';
import {KitShelfGallery} from './episodes/sample-v2/shelf/KitGallery';
import {SensingShelfGallery} from './episodes/sample-v2/shelf/SensingGallery';
import {FootballShelfGallery} from './episodes/sample-v2/shelf/FootballGallery';
import {RoadsideShelfGallery} from './episodes/sample-v2/shelf/RoadsideGallery';
import {HometownShelfGallery} from './episodes/sample-v2/shelf/HometownGallery';
import {FloraShelfGallery} from './episodes/sample-v2/shelf/FloraGallery';
import {FaunaShelfGallery} from './episodes/sample-v2/shelf/FaunaGallery';
import {SkiesShelfGallery} from './episodes/sample-v2/shelf/SkiesGallery';
import {HomeplaceShelfGallery} from './episodes/sample-v2/shelf/HomeplaceGallery';
import {TejanoShelfGallery} from './episodes/sample-v2/shelf/TejanoGallery';
import {BlacktexasShelfGallery} from './episodes/sample-v2/shelf/BlacktexasGallery';
import {ClinicShelfGallery} from './episodes/sample-v2/shelf/ClinicGallery';
import {ComputeShelfGallery} from './episodes/sample-v2/shelf/ComputeGallery';
import {FieldsShelfGallery} from './episodes/sample-v2/shelf/FieldsGallery';
import {ScienceShelfGallery} from './episodes/sample-v2/shelf/ScienceGallery';
import {ChromeGalleryV3} from './episodes/sample-v3/ChromeGalleryV3';
import {CastGalleryV3} from './episodes/sample-v3/CastGalleryV3';
import {CottonTwinV3} from './episodes/sample-v3/CottonTwinV3';
import {BoxOnBottomFilm} from './episodes/2026-11-15/BoxOnBottomFilm';
import {SetsItDownFilm} from './episodes/2026-11-14/SetsItDownFilm';
import {CreekWatchFilm} from './episodes/2026-11-16/CreekWatchFilm';
import {RedZoneFilm} from './episodes/2026-11-17/RedZoneFilm';
import {FetchBagFilm} from './episodes/2026-11-18/FetchBagFilm';
import {TransferCallFilm} from './episodes/2026-11-19/TransferCallFilm';
import {BlankBoxesFilm} from './episodes/2026-11-20/BlankBoxesFilm';
import {CurbCameraFilm} from './episodes/2026-11-21/CurbCameraFilm';
import {LeakSatelliteFilm} from './episodes/2026-11-22/LeakSatelliteFilm';
import {DroneDinnerFilm} from './episodes/2026-11-24/DroneDinnerFilm';
import {SmokeWatchFilm} from './episodes/2026-11-25/SmokeWatchFilm';
import {SteamAheadFilm} from './episodes/2026-11-26/SteamAheadFilm';
import {ScanLineFilm} from './episodes/2026-11-27/ScanLineFilm';
import {HostFilm} from './episodes/2026-11-28/HostFilm';
import {LineFilm} from './episodes/2026-11-29/LineFilm';
import {DraftFilm} from './episodes/2026-11-30/DraftFilm';
import {JuneFilm} from './episodes/2026-12-01/JuneFilm';
import {ClearDayFilm} from './episodes/2026-12-02/ClearDayFilm';
import {DipPinFilm} from './episodes/2026-12-04/DipPinFilm';
import {EmptyCabFilm} from './episodes/2026-12-06/EmptyCabFilm';
import {RackCountFilm} from './episodes/2026-12-07/RackCountFilm';
import {ErScribeFilm} from './episodes/2026-12-08/ErScribeFilm';
import {FlightDataFilm} from './episodes/2026-12-09/FlightDataFilm';
import {SkinSortsFilm} from './episodes/2026-12-11/SkinSortsFilm';
import {PorchLegsFilm} from './episodes/2026-12-16/PorchLegsFilm';
import {ShipPingsFilm} from './episodes/2026-12-17/ShipPingsFilm';
import {SolarLineFilm} from './episodes/2026-12-18/SolarLineFilm';
import {ColdStunFilm} from './episodes/2026-12-23/ColdStunFilm';
import {BarePatchFilm} from './episodes/2026-12-25/BarePatchFilm';
import {DogCarFilm} from './episodes/2026-12-26/DogCarFilm';
import {HandsKnowFilm} from './episodes/2026-12-29/HandsKnowFilm';
import {RollerFilm} from './episodes/2027-01-01/RollerFilm';
import {MixFilm} from './episodes/2026-12-30/MixFilm';
import {FallsFilm} from './episodes/2026-12-31/FallsFilm';
import {ReportLieFilm} from './episodes/2026-12-24/ReportLieFilm';
import {KeepingTrapFilm} from './episodes/2026-12-03/KeepingTrapFilm';
import {LeakReviewFilm} from '../modern/episodes/2026-10-21/LeakReviewFilm';

/**
 * THE DAILY LANE'S EPISODES. One import and one line per edition, added by that day's run.
 *
 * An episode is a React component taking FilmRenderProps: the timed board, the scene and shot on
 * screen, the film clock (`time_s`) and the shot clock (`shot_s`). It draws the story. The stage
 * around it (the county's region plate, captions, credits) is DailyFilm's.
 *
 * `daily-sample` is the smallest episode that renders and is the skeleton to copy.
 * `look-v2-sample-1112` redraws the first 24 seconds of brush-hides-1112 with the look v2 kit
 * (src/look/), the side by side reference for the new standard. Not an edition.
 * `look-v2-regions` stands one person in whichever of the ten v2 regions a board names, the
 * reference sheet for src/look/regions.tsx. Not an edition.
 * `look-v2-machines` stands each hero machine, library drawing or v2 by the board's look.
 * `look-v2-props` stands each common animal and prop, library drawing or v2 by the board's look.
 * `look-v3-chrome` lays out the look v3 frame chrome: three art directions side by side, and every
 * plate style with and without its source. Render it on a board with `look: "v3"`. Not an edition.
 * `look-v3-cast` stands 24 people on the look v3 rig (look3/FigureV3.tsx): the roster and six invented
 * ids, then faces close up, then one person through every turn and pose. Carries its own art. Not an edition.
 * `look-v2-shelf-kit` stands the kit set, library drawing or v2 by the board's look.
 * `look-v2-shelf-sensing` stands the sensing set, library drawing or v2 by the board's look.
 * `look-v2-shelf-football` stands the football set, library drawing or v2 by the board's look.
 * `look-v2-shelf-roadside` stands the roadside set, library drawing or v2 by the board's look.
 * `look-v2-shelf-hometown` stands the hometown set, library drawing or v2 by the board's look.
 * `look-v2-shelf-flora` stands the flora set, library drawing or v2 by the board's look.
 * `look-v2-shelf-fauna` stands the fauna set, library drawing or v2 by the board's look.
 * `look-v2-shelf-skies` stands the skies set, library drawing or v2 by the board's look.
 * `look-v2-shelf-homeplace` stands the homeplace set, library drawing or v2 by the board's look.
 * `look-v2-shelf-tejano` stands the tejano set, library drawing or v2 by the board's look.
 * `look-v2-shelf-blacktexas` stands the blacktexas set, library drawing or v2 by the board's look.
 * `look-v2-shelf-clinic` stands the clinic set, library drawing or v2 by the board's look.
 * `look-v2-shelf-compute` stands the compute set, library drawing or v2 by the board's look.
 * `look-v2-shelf-fields` stands the fields set, library drawing or v2 by the board's look.
 * `look-v2-shelf-science` stands the science set, library drawing or v2 by the board's look.
 * `look-v2-cast` draws the roster and every old pose and emotion, old rig or v2 by the board's look.
 * `reference-2026-10-21` is the last film the old lane shipped, kept here so the daily lane can be
 * rendered end to end from a real board at any time (`scripts/lean.py selftest --render`).
 */
export const dailyEpisodes: Record<string, React.FC<FilmRenderProps>> = {
  'daily-sample': SampleFilm,
  'empty-seat-1111': EmptySeatFilm,
  'brush-hides-1112': BrushHidesFilm,
  'reference-2026-10-21': LeakReviewFilm,
  'look-v2-sample-1112': BrushHidesV2,
  'creek-watch-1116': CreekWatchFilm,
  'look-v2-regions': RegionsGallery,
  'look-v2-cast': CastGallery,
  'look-v2-machines': MachineGallery,
  'look-v2-props': PropsGallery,
  'look-v2-shelf-kit': KitShelfGallery,
  'look-v2-shelf-sensing': SensingShelfGallery,
  'look-v2-shelf-football': FootballShelfGallery,
  'look-v2-shelf-roadside': RoadsideShelfGallery,
  'look-v2-shelf-hometown': HometownShelfGallery,
  'look-v2-shelf-flora': FloraShelfGallery,
  'look-v2-shelf-fauna': FaunaShelfGallery,
  'look-v2-shelf-skies': SkiesShelfGallery,
  'look-v2-shelf-homeplace': HomeplaceShelfGallery,
  'look-v2-shelf-tejano': TejanoShelfGallery,
  'look-v2-shelf-blacktexas': BlacktexasShelfGallery,
  'look-v2-shelf-clinic': ClinicShelfGallery,
  'look-v2-shelf-compute': ComputeShelfGallery,
  'look-v2-shelf-fields': FieldsShelfGallery,
  'look-v2-shelf-science': ScienceShelfGallery,
  'look-v3-chrome': ChromeGalleryV3,
  'look-v3-cast': CastGalleryV3,
  'sample-v3-cotton': CottonTwinV3,
  'sets-it-down-1114': SetsItDownFilm,
  'box-on-bottom-1115': BoxOnBottomFilm,
  'red-zone-1117': RedZoneFilm,
  'fetch-bag-1118': FetchBagFilm,
  'transfer-call-1119': TransferCallFilm,
  'blank-boxes-1120': BlankBoxesFilm,
  'curb-camera-1121': CurbCameraFilm,
  'leak-satellite-1122': LeakSatelliteFilm,
  'drone-dinner-1124': DroneDinnerFilm,
  'smoke-watch-1125': SmokeWatchFilm,
  'steam-ahead-1126': SteamAheadFilm,
  'scan-line-1127': ScanLineFilm,
  'ai-host-1128': HostFilm,
  'line-listens-1129': LineFilm,
  'draft-check-1130': DraftFilm,
  'june-july-1201': JuneFilm,
  'clear-day-1202': ClearDayFilm,
  'keeping-trap-1203': KeepingTrapFilm,
  'dip-pin-1204': DipPinFilm,
  'empty-cab-1206': EmptyCabFilm,
  'rack-count-1207': RackCountFilm,
  'er-scribe-1208': ErScribeFilm,
  'flight-data-1209': FlightDataFilm,
  'skin-sorts-1211': SkinSortsFilm,
  'porch-legs-1216': PorchLegsFilm,
  'ship-pings-1217': ShipPingsFilm,
  'solar-line-1218': SolarLineFilm,
  'report-lie-1224': ReportLieFilm,
  'cold-stun-1223': ColdStunFilm,
  'bare-patch-1225': BarePatchFilm,
  'dog-car-1226': DogCarFilm,
  'hands-know-1229': HandsKnowFilm,
  'cell-mix-1230': MixFilm,
  'bat-falls-1231': FallsFilm,
  'empty-roller-0101': RollerFilm,
};
