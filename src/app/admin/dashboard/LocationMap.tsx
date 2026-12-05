'use client';
import {useEffect} from 'react';
import {MapContainer,TileLayer,Marker,Circle,useMap,useMapEvents} from 'react-leaflet';
import L from 'leaflet';
type Props={latitude:number|null;longitude:number|null;radius:number;accuracy:number|null;onSelect:(latitude:number,longitude:number)=>void};
const start:[number,number]=[6.335,5.6037];
const pointIcon=L.divIcon({className:'',html:'<span style="display:block;width:18px;height:18px;border:3px solid white;border-radius:50%;background:#1b78e5;box-shadow:0 1px 8px #111"></span>',iconSize:[18,18],iconAnchor:[9,9]});
function FollowPoint({lat,lng}:{lat:number|null;lng:number|null}){const map=useMap();useEffect(()=>{if(lat!==null&&lng!==null)map.flyTo([lat,lng],18,{duration:.6});},[lat,lng,map]);return null;}
function MapClick({onSelect}:{onSelect:(latitude:number,longitude:number)=>void}){useMapEvents({click(event){onSelect(event.latlng.lat,event.latlng.lng);}});return null;}
export default function LocationMap({latitude,longitude,radius,accuracy,onSelect}:Props){
 const selected:[number,number]|null=latitude!==null&&longitude!==null?[latitude,longitude]:null;
 return <div className="mapPickerWrap">
  <MapContainer center={selected??start} zoom={selected?18:15} maxZoom={20} scrollWheelZoom className="classroomMap">
   <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={20}/>
   <MapClick onSelect={onSelect}/>
   <FollowPoint lat={latitude} lng={longitude}/>
   {selected&&<><Marker position={selected} icon={pointIcon}/>{accuracy!==null&&<Circle center={selected} radius={accuracy} pathOptions={{color:'#64748b',fillColor:'#94a3b8',fillOpacity:.12,weight:1,dashArray:'4 4'}}/>}<Circle center={selected} radius={radius} pathOptions={{color:'#1b78e5',fillColor:'#1b78e5',fillOpacity:.16,weight:2}}/></>}
  </MapContainer>
  <div className="mapPointStatus">{selected?('Classroom point: '+latitude!.toFixed(6)+', '+longitude!.toFixed(6)+(accuracy!==null?' · estimated device accuracy ±'+Math.round(accuracy)+' m':' · manually selected')):'Tap the map to select the classroom point, or use device GPS.'}</div>
 </div>;
}
