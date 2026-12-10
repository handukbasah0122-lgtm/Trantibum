/**
 * Peta seluruh aset game + saklar mode Greybox vs Aset Final.
 * Plan 5.1 mengaktifkan USE_REAL_ASSETS = true untuk peta Tiled dan spritesheet.
 */

export const USE_REAL_ASSETS = true;

export const ASSET_MANIFEST = {
  tilesets: {
    city_32: 'assets/tilesets/city_32.png'
  },
  maps: {
    map_gerbang: 'assets/maps/map_gerbang.json',
    map_halaman: 'assets/maps/map_halaman.json',
    map_gang: 'assets/maps/map_gang.json'
  },
  sprites: {
    spr_player: { path: 'assets/sprites/spr_player.png', frameWidth: 32, frameHeight: 32 },
    spr_satpol: { path: 'assets/sprites/spr_satpol.png', frameWidth: 32, frameHeight: 32 },
    spr_pkl: { path: 'assets/sprites/spr_pkl.png', frameWidth: 32, frameHeight: 32 },
    spr_siswa_01: { path: 'assets/sprites/spr_siswa_01.png', frameWidth: 32, frameHeight: 32 },
    spr_kantin: { path: 'assets/sprites/spr_kantin.png', frameWidth: 32, frameHeight: 32 },
    spr_parkir: { path: 'assets/sprites/spr_parkir.png', frameWidth: 32, frameHeight: 32 }
  },
  props: {
    prop_gerobak: 'assets/props/prop_gerobak.png',
    prop_coretan: 'assets/props/prop_coretan.png',
    prop_mural: 'assets/props/prop_mural.png',
    prop_spanduk: 'assets/props/prop_spanduk.png',
    prop_pos_jaga: 'assets/props/prop_pos_jaga.png',
    prop_sampah: 'assets/props/prop_sampah.png'
  },
  portraits: {
    player: 'assets/portraits/player',
    pak_komandan: 'assets/portraits/pak_komandan',
    bang_udin: 'assets/portraits/bang_udin',
    raka: 'assets/portraits/raka',
    bu_kantin: 'assets/portraits/bu_kantin',
    mas_parkir: 'assets/portraits/mas_parkir'
  },
  audio: {
    bgm_pagi: 'assets/audio/bgm_pagi.mp3',
    sfx_blip: 'assets/audio/sfx_blip.wav',
    sfx_sirene: 'assets/audio/sfx_sirene.wav',
    sfx_win: 'assets/audio/sfx_win.wav',
    sfx_lose: 'assets/audio/sfx_lose.wav'
  }
};
