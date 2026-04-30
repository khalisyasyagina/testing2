    const basemapDark = 'https://basemap.mapid.io/styles/dark/style.json?key=69edbd326b53837be3ddfd17';
    const basemapStreet = 'https://basemap.mapid.io/styles/street-2d-building/style.json?key=69edbd326b53837be3ddfd17';
    const basemapSatelite = 'https://basemap.mapid.io/styles/satellite/style.json?key=69edbd326b53837be3ddfd17';

    //nanti kalau mau ganti ganti basemap, di style nya nnti tinggal panggil variabel nya aja
    const map = new maplibregl.Map({
    container:'map',
    style: basemapStreet, //ini basemapnya
    center: [95.318186, 5.551669],//koordinat wilayah yang bakal dipanggil, formatnya x y
    zoom: 13 //tinggkat zoomnya 0-22, 0 itu bisa seluruh dunia
})


function loadPariwisata() {
    console.log("PARIWISATA KELOAD");
}

// URL API data
const url_pariwisata = 'https://geoserver.mapid.io/layers_new/get_layer?api_key=4246a96e4ee94655b5c0f3104d630d95&layer_id=69edff1c1adb68b4b7d9c930&project_id=69edfefac37c0f35bb707850';
const url_penginapan = 'https://geoserver.mapid.io/layers_new/get_layer?api_key=4246a96e4ee94655b5c0f3104d630d95&layer_id=69ef9b201adb68b4b72e9f02&project_id=69edfefac37c0f35bb707850';
const url_admBandaAceh = 'https://geoserver.mapid.io/layers_new/get_layer?api_key=4246a96e4ee94655b5c0f3104d630d95&layer_id=69ee0c59c37c0f35bb732579&project_id=69edfefac37c0f35bb707850'

    window.flyToLocation = function(lng, lat){
      // console.log("Fly to:", lng, lat);

      map.flyTo({
        center: [lng, lat],
        zoom: 18
      });
    }
let hasilPariwisataData;    //untuk dipake isochrone dan buffer
let hasilPenginapanData;    

map.on('load', () =>{
      async function loadData(){            //membuat fungsi asyncronus
    //mengambil data pariwisata dari API
    const pariwisataResponse = await fetch(url_pariwisata);    //await dipake karena ini asyncronus
    //mengonversi respons menjadi format JSOn
    const pariwisataData = await pariwisataResponse.json();   //untuk ubah data jadi file json
    
    hasilPariwisataData = pariwisataData;     //untuk bisa diambil di fungsi execute di bawah (isochrone)

    //menampilkan data pariwisata di konsol untuk di verfikasi
    console.log(pariwisataResponse);
    console.log(pariwisataData);

    //menambah data pariwisata ke peta
    map.addSource('pariwisata', {
      type: 'geojson',
      data: pariwisataData,
    });

        //nambahin data baru khusus untuk peta cluster
        map.addSource('pariwisatacluster', {
            type: 'geojson',
            data: pariwisataData,
            cluster: true,        //untuk nampilin peta cluster nanti
            clusterRadius: 100,
        });

    //menambahakan layer titik pariwisata
    map.addLayer({
      id: 'PariwisataLayer',
      source: 'pariwisata',
      type: 'circle',
      paint: {
        //'circle-color': ['match', ['get', 'TIPE_2'], 'BIOSKOP', '#F9C80E', 'TEMPAT WISATA ALAM', '#F86624', 'TEMPAT WISATA BUDAYA DAN SEJARAH', '#EA3546', 'TEMPAT HIBURAN', '#662E9B', '#90BE6D'],
        'circle-color': '#EA3546',
        'circle-radius': 5,
        'circle-stroke-width': 1,
        'circle-stroke-color': '#FFFFFF'
      },
      layout:{
        'visibility': 'visible'
      }
    })

//menambah layer untuk heatmap
    map.addLayer({
          id: 'PariwisataHeatmap',
          source: 'pariwisata',
          type: 'heatmap',
          maxzoom: 14,
          paint: {
            "heatmap-weight": [
              "interpolate",
              ["linear"],
              ["get", "value"],
              0,
              0,
              10,
              1,
            ],
            "heatmap-intensity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              0,
              0.6,
              15,
              2,
            ],
            "heatmap-color": [
              "interpolate",
              ["linear"],
              ["heatmap-density"],
              0,
              "rgba(0,0,255,0)",
              0.1,
              "blue",
              0.3,
              "cyan",
              0.5,
              "lime",
              0.7,
              "yellow",
              1,
              "red",
            ],
            "heatmap-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              0,
              2,
              9,
              20,
              15,
              60,
            ],
            "heatmap-opacity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              8,
              1,
              14,
              0.3,
            ],
          },
          layout:{
            'visibility': 'visible'
      },
    });


//layer dalam bentuk cluster
    map.addLayer({
            id: 'PariwisataCluster',
            type: 'circle',
            source: 'pariwisatacluster',
            filter: ['has', 'point_count'], // HANYA menampilkan fitur yang punya point_count
            paint: {
                'circle-color': [
                    'step',
                    ['get', 'point_count'],
                    '#51d698ff', // Warna jika di bawah 10 titik
                    5,
                    '#f2f244ff', // Warna jika antara 10 - 20 titik
                    15,
                    '#f35415ff'  // Warna jika di atas 20 titik
                ],
                'circle-radius': [
                    'step',
                    ['get', 'point_count'],
                    10,  // Radius default
                    7, 15,
                    10, 30, // Jika titik > 10, radius jadi 30
                    20, 40  // Jika titik > 20, radius jadi 40
                ],
            },
            layout:{
                'visibility': 'visible'
        }
    });


//layer untuk cluster dlm angka
    map.addLayer({
        id: 'pariwisatacluster-count',
        type: 'symbol',
        source: 'pariwisatacluster',
        filter: ['has', 'point_count'],
        layout: {
            'text-field': '{point_count_abbreviated}', // Menampilkan angka
            'text-size': 12,
            'visibility': 'visible'
            },
    });


//layer untuk poin tunggal (biar ga kerumunan)
    map.addLayer({
        id: 'unclusteredpariwisata-layer',
        type: 'circle',
        source: 'pariwisatacluster',
        filter: ['!', ['has', 'point_count']], // HANYA menampilkan yang BUKAN cluster
        paint: {
            'circle-color': '#11b4da',
            'circle-radius': 6,
            'circle-stroke-width': 1,
            'circle-stroke-color': '#fff'
            },
            layout:{
                'visibility': 'visible'
        }
    });


//DATA Penginapan
    // hasilPenginapanData = penginapanData;

    const penginapanResponse = await fetch(url_penginapan);
    const penginapanData = await penginapanResponse.json();

    hasilPenginapanData = penginapanData;

      //menambah data  ke peta
    map.addSource('penginapan', {
      type: 'geojson',
      data: penginapanData
    });

     //menambhakan layer
    map.addLayer({
      id: 'PenginapanLayer',
      source: 'penginapan',
      type: 'circle',
      paint: {
        'circle-color': '#fff018',
        'circle-radius': 5,
        'circle-stroke-width': 1,
        'circle-stroke-color': '#FFFFFF'
      },
      layout:{
        'visibility': 'visible'
      }
    });

//DATA ADM
    //mengambil data dari API
    const administrasiResponse = await fetch(url_admBandaAceh);    //await dipake karena ini asyncronus
    //mengonversi respons menjadi format JSOn
    const adminstrasiData = await administrasiResponse.json();   //untuk ubah data jadi file json
    
    //menambah data  ke peta
    map.addSource('administrasi', {
      type: 'geojson',
      data: adminstrasiData
    });

     //menambhakan layer
    map.addLayer({
      id: 'AdministrasiLayer',
      source: 'administrasi',
      type: 'fill',
      paint: {
        'fill-color': '#03CEA4',
        'fill-opacity': 0.5
      },
      layout:{
        'visibility': 'visible'
      }

    }, 'PariwisataLayer') // ini fungsinya biar si adm dibawah pariwisata tanpa perlu ubah posisi barisnya di js

    //TURF JS
    // //menghitung luas polygon (geojson)
    const luasBandaAceh = turf.area(adminstrasiData);        // didalam () geojson nya, satuan luas nya m2, kalau mau ubah harus diconvert

    const luasBandaAceh_km = turf.convertArea(luasBandaAceh, 'meters', 'kilometers');

    // //BUFFER
    // const buffer_penginapan = turf.buffer(penginapanData, 300, {units:'meters'});
    // console.log('buffer', buffer_penginapan)

    // map.addSource('bufferpenginapan',{
    //     type: 'geojson',
    //     data: buffer_penginapan,
    // })
    // //nampilin map nya
    // map.addLayer({
    //     id: 'buffer-penginapan-layer',
    //     source: 'bufferpenginapan',
    //     type: 'fill',
    //     paint: {
    //         'fill-color': '#d209ff',
    //         'fill-opacity': 0.3,
    //     }
    // })
  }
  loadData(); //diperlukan untuk memanggil data karena map nya menggunakan fungsi
})

//buat pop up
map.on('click', 'PariwisataLayer', (event)=>{     //event bisa disingkat e
  
  //buat dapetin koordinat dan feature kalau di klik
  const coordinates = event.lngLat;
  const features = event.features[0].properties;

  // buat nampilin data yang di klik di console
  console.log('Features', features);
  console.log('Hasil Klik', event);

  //ini buat konten html yang bakal keluar kalau di klik
  const html = `
    <div>
        <h1> Informasi Wisata </h1>
        <p> Nama Lokasi: "${features.NAMA}"<br>
        Tipe Wisata: ${features.TIPE_3}<br>
        Alamat: ${features.ALAMAT}
        </p>
    <div>
  `
  new maplibregl.Popup()    //buat popup
  .setHTML(html)            //atur konten html buat popup
  .setLngLat(coordinates)   //atur posisi popup
  .addTo(map);              //nambahin popup ke peta 
});

map.on('click', 'AdministrasiLayer', (event)=>{     //event bisa disingkat e
  
  const coordinates = event.lngLat;
  const features = event.features[0].properties;

  console.log('Features', features);
  console.log('Hasil Klik', event);

  const html = `
    <div>
        <h1><b> Selamat Datang di Banda Aceh^^ </b></h1>
        <p> Ayo pilih lokasi tujuan kamu!<br>
        Disini, jangan lupa pake <i>sunscreen</i> ya!
        </p>
    <div>
  `
  new maplibregl.Popup().setHTML(html).setLngLat(coordinates).addTo(map);
});


// Fungsi untuk mengubah gaya peta ke gaya satelit
window.updateStyleToSatellite = ()=>{
    map.setStyle(basemapSatelite);
    loadData(); // Memanggil fungsi loadData untuk memuat ulang data setelah mengubah gaya peta
}
// Fungsi untuk mengubah gaya peta ke gaya dark
window.updateStyleToDark = ()=>{
    map.setStyle(basemapDark)
    loadData(); // Memanggil fungsi loadData untuk memuat ulang data setelah mengubah gaya peta
}
// Fungsi untuk mengubah gaya peta ke gaya street
window.updateStyleToStreet = ()=>{
    map.setStyle(basemapStreet)
    loadData(); // Memanggil fungsi loadData untuk memuat ulang data setelah mengubah gaya peta
}


//buat toggle layer
window.toggleLayerPariwisata = () =>{
  const visibility = map.getLayoutProperty('PariwisataLayer', 'visibility')
  const nextState = visibility === 'visible' ? 'none' : 'visible';    //ini mirip kaya if else
  console.log('visibility', visibility);
  map.setLayoutProperty('PariwisataLayer', 'visibility', nextState);
}

window.toggleLayerPenginapan = () =>{
  const visibility = map.getLayoutProperty('PenginapanLayer', 'visibility')
  const nextState = visibility === 'visible' ? 'none' : 'visible';    //ini mirip kaya if else
  console.log('visibility', visibility);
  map.setLayoutProperty('PenginapanLayer', 'visibility', nextState);
}

window.toggleLayerAdministrasi = () =>{
  const visibility = map.getLayoutProperty('AdministrasiLayer', 'visibility')
  const nextState = visibility === 'visible' ? 'none' : 'visible';    //ini mirip kaya if else
  console.log('visibility', visibility);
  map.setLayoutProperty('AdministrasiLayer', 'visibility', nextState);
}

window.toggleLayerHeatmap = () =>{
    const visibility = map.getLayoutProperty('PariwisataHeatmap', 'visibility')
    const nextState = visibility === 'visible' ? 'none' : 'visible';    //ini mirip kaya if else
    console.log('visibility', visibility);
    map.setLayoutProperty('PariwisataHeatmap', 'visibility', nextState);
}

window.toggleLayerCluster = () =>{
    const visibility = map.getLayoutProperty('PariwisataCluster', 'visibility')
    const nextState = visibility === 'visible' ? 'none' : 'visible';    //ini mirip kaya if else
    console.log('visibility', visibility);
    map.setLayoutProperty('PariwisataCluster', 'visibility', nextState);
}

window.toggleLayerBufferPenginapan = () =>{
    const visibility = map.getLayoutProperty('buffer-penginapan-layer', 'visibility')
    const nextState = visibility === 'visible' ? 'none' : 'visible';    //ini mirip kaya if else
    console.log('visibility', visibility);
    map.setLayoutProperty('buffer-penginapan-layer', 'visibility', nextState);
}

/**
 * setPaint: Mengubah properti visual (paint property) secara real-time.
 * Digunakan untuk mengganti warna atau opacity via slider/color picker.
 */
window.setPaintPariwisata = (value) => {
    map.setPaintProperty('PariwisataLayer', 'circle-color', value);
}
window.setPaintOpacityPariwisata = (value) => {
    map.setPaintProperty('PariwisataLayer', 'circle-opacity', value);
}

window.setPaintPenginapan = (value) => {
    map.setPaintProperty('PenginapanLayer', 'circle-color', value);
}
window.setPaintOpacityPenginapan = (value) => {
    map.setPaintProperty('PenginapanLayer', 'circle-opacity', value);
}

window.setPaintAdministrasi = (value) => {
    map.setPaintProperty('AdministrasiLayer', 'fill-color', value);
}
window.setPaintOpacityAdministrasi = (value) => {
    map.setPaintProperty('AdministrasiLayer', 'fill-opacity', value);
}

window.filterPariwisataType = (value)=>{
    if (value === 'all') map.setFilter('PariwisataLayer', null);
    else map.setFilter('PariwisataLayer', [
        '==',
        ['get', 'TIPE_2'],
        value
    ],
)
}

window.filterPenginapanType = (value)=>{
    if (value === 'all') map.setFilter('PenginapanLayer', null);
    else map.setFilter('PenginapanLayer', [
        '==',
        ['get', 'TIPE_2'],
        value
    ],
)
}

const bufferbuttonRun = document.getElementById('bufferbutton-run')
bufferbuttonRun.addEventListener('click', ()=>executeBuffer());

async function executeBuffer() {

  // ambil input dari HTML
  const distance = Number(document.getElementById('Distance').value);

  console.log('Distance:', distance);

  // bikin buffer dari data penginapan
  const buffer_penginapan = turf.buffer(hasilPenginapanData, distance, { units: 'meters' });

  // update / tambah layer
  if (map.getSource('bufferpenginapan')) {
    map.getSource('bufferpenginapan').setData(buffer_penginapan);
  } else {
    map.addSource('bufferpenginapan', {
      type: 'geojson',
      data: buffer_penginapan,
    });

    map.addLayer({
      id: 'buffer-penginapan-layer',
      source: 'bufferpenginapan',
      type: 'fill',
      paint: {
        'fill-color': '#d209ff',
        'fill-opacity': 0.3,
      }
    });
  }

    //untuk nampilin hasil analisis buffer
    let resultStringBuffer= "";
    for (let index = 0; index < hasilPenginapanData.features.length; index++) {
      //ambil data penginapan
      const element = hasilPenginapanData.features[index];

      //ambil koordinat penginapan
      const lat = element.geometry.coordinates[1];
      const lng = element.geometry.coordinates[0];

      //membuat point dan polygon
      const pt = turf.point([lng, lat]);
      const ply = turf.polygon(buffer_penginapan.geometry.coordinates);

      //memberi tau mapliber titik penginapan yg ada didalam si buffer aja
      if(turf.booleanPointInPolygon(pt, ply)){
        //kalau iya nampilin penginapan dalam jangkauan buffer
        resultStringBuffer += `<li onclick="flyToLocation(${lng}, ${lat})" class="cursor-pointer hover:text-[#E3170A]"> Penginapan ${element.properties.NAMA}</li>`;
      }
      //nampilin pariwisata
      document.getElementById('result').innerHTML = resultStringBuffer;
    }

    window.flyToLocation = function(lng, lat){
      // console.log("Fly to:", lng, lat);

      map.flyTo({
        center: [lng, lat],
        zoom: 18
      });
    }
}