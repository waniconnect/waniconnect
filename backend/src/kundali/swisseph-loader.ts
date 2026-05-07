export type SwissEphInstance = {
  readonly SE_MOON: number;
  readonly SE_MARS: number;
  readonly SEFLG_SWIEPH: number;
  readonly SEFLG_SPEED: number;
  readonly SEFLG_SIDEREAL: number;
  readonly SE_SIDM_LAHIRI: number;
  initSwissEph(): Promise<void>;
  set_sid_mode(sidmode: number, t0: number, ayan_t0: number): void;
  julday(year: number, month: number, day: number, hour: number): number;
  calc_ut(jd: number, body: number, flags: number): Float64Array;
};

type SwissEphCtor = new () => SwissEphInstance;

const importEsm = new Function('specifier', 'return import(specifier)') as (
  specifier: string,
) => Promise<{ default: SwissEphCtor }>;

export async function loadSwissEph(): Promise<SwissEphInstance> {
  const module = await importEsm('swisseph-wasm');
  const SwissEph = module.default;
  const instance = new SwissEph();
  await instance.initSwissEph();
  instance.set_sid_mode(instance.SE_SIDM_LAHIRI, 0, 0);
  return instance;
}