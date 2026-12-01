export interface ProvinceItem {
  id: string;
  name: string;
  cities: string[];
}

export const INDONESIA_PROVINCES: ProvinceItem[] = [
  {
    id: 'dki-jakarta',
    name: 'DKI Jakarta',
    cities: [
      'Kota Jakarta Pusat',
      'Kota Jakarta Utara',
      'Kota Jakarta Barat',
      'Kota Jakarta Selatan',
      'Kota Jakarta Timur',
      'Kabupaten Kepulauan Seribu',
    ],
  },
  {
    id: 'jawa-barat',
    name: 'Jawa Barat',
    cities: [
      'Kota Bandung',
      'Kabupaten Bandung',
      'Kota Bekasi',
      'Kota Depok',
      'Kota Bogor',
      'Kabupaten Bogor',
      'Kabupaten Karawang',
      'Kota Cirebon',
    ],
  },
  {
    id: 'jawa-tengah',
    name: 'Jawa Tengah',
    cities: [
      'Kota Semarang',
      'Kota Surakarta',
      'Kabupaten Banyumas',
      'Kota Magelang',
      'Kabupaten Kudus',
      'Kota Tegal',
      'Kabupaten Cilacap',
    ],
  },
  {
    id: 'jawa-timur',
    name: 'Jawa Timur',
    cities: [
      'Kota Surabaya',
      'Kota Malang',
      'Kabupaten Sidoarjo',
      'Kabupaten Gresik',
      'Kota Kediri',
      'Kabupaten Banyuwangi',
      'Kota Madiun',
    ],
  },
  {
    id: 'di-yogyakarta',
    name: 'DI Yogyakarta',
    cities: [
      'Kota Yogyakarta',
      'Kabupaten Sleman',
      'Kabupaten Bantul',
      'Kabupaten Kulon Progo',
      'Kabupaten Gunungkidul',
    ],
  },
  {
    id: 'bali',
    name: 'Bali',
    cities: [
      'Kota Denpasar',
      'Kabupaten Badung',
      'Kabupaten Gianyar',
      'Kabupaten Tabanan',
      'Kabupaten Buleleng',
      'Kabupaten Karangasem',
    ],
  },
];

export function getCitiesByProvince(provinceName: string): string[] {
  const found = INDONESIA_PROVINCES.find((prov) => prov.name === provinceName);
  return found ? found.cities : [];
}
