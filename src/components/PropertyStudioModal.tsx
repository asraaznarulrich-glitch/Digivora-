import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Armchair, BedDouble, Car, Flower2, Lamp, Move, RotateCw, Sofa, Trees, Waves, X, Trash2, Home, DoorOpen } from 'lucide-react';

type StudioMode = 'interior' | 'exterior';
type ItemType = 'sofa' | 'bed' | 'table' | 'chair' | 'lamp' | 'wardrobe' | 'plant' | 'pool' | 'tree' | 'garage' | 'flowerbed';
interface StudioItem { id: string; type: ItemType; x: number; z: number; rotation: number; }
interface Props { projectId: string; propertyName: string; balance: number; onCharge: (amount: number, label: string) => boolean; onClose: () => void; }

const CATALOG: Array<{type:ItemType;label:string;price:number;mode:StudioMode;icon:React.FC<{size?:number}>}> = [
  {type:'sofa',label:'Canapé',price:650,mode:'interior',icon:Sofa},
  {type:'bed',label:'Lit double',price:900,mode:'interior',icon:BedDouble},
  {type:'table',label:'Table',price:350,mode:'interior',icon:Home},
  {type:'chair',label:'Chaise',price:180,mode:'interior',icon:Armchair},
  {type:'lamp',label:'Lampe',price:220,mode:'interior',icon:Lamp},
  {type:'wardrobe',label:'Armoire',price:520,mode:'interior',icon:DoorOpen},
  {type:'plant',label:'Plante',price:120,mode:'interior',icon:Flower2},
  {type:'pool',label:'Piscine',price:2400,mode:'exterior',icon:Waves},
  {type:'tree',label:'Arbre',price:280,mode:'exterior',icon:Trees},
  {type:'garage',label:'Garage',price:1800,mode:'exterior',icon:Car},
  {type:'flowerbed',label:'Massif fleuri',price:160,mode:'exterior',icon:Flower2},
];

function makeFurniture(item: StudioItem): THREE.Group {
  const g = new THREE.Group(); g.userData.itemId = item.id; g.position.set(item.x,0,item.z); g.rotation.y=item.rotation;
  const mat=(color:number,roughness=0.78)=>new THREE.MeshStandardMaterial({color,roughness});
  const box=(w:number,h:number,d:number,y:number,color:number,x=0,z=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);};
  const cyl=(r:number,h:number,y:number,color:number,x=0,z=0)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),mat(color));m.position.set(x,y,z);m.castShadow=true;g.add(m);};
  switch(item.type){
    case 'sofa': box(2.25,.42,.9,.38,0x64748b);box(2.25,.78,.22,.78,0x475569,0,-.34);box(.22,.55,.9,.58,0x475569,-1.02,0);box(.22,.55,.9,.58,0x475569,1.02,0);break;
    case 'bed': box(2.1,.28,2.65,.25,0x8b7355);box(2.05,.16,2.45,.48,0xf1f5f9);box(2.1,.9,.16,.65,0x8b7355,0,-1.2);box(.78,.18,.5,.65,0xffffff,-.52,-.78);box(.78,.18,.5,.65,0xffffff,.52,-.78);break;
    case 'table': box(1.55,.13,1.05,.82,0x9a6b42);for(const x of [-.62,.62])for(const z of [-.38,.38])box(.1,.78,.1,.39,0x6b442a,x,z);break;
    case 'chair': box(.72,.14,.72,.48,0x9a6b42);box(.72,.78,.13,.88,0x6b442a,0,-.29);for(const x of [-.27,.27])for(const z of [-.27,.27])box(.09,.48,.09,.24,0x6b442a,x,z);break;
    case 'lamp': cyl(.24,.12,.08,0x334155);cyl(.045,.95,.58,0xcbd5e1);cyl(.25,.28,1.15,0xfbbf24);break;
    case 'wardrobe': box(1.45,2.05,.62,1.03,0x9a6b42);box(.035,1.65,.04,1.03,0xd6b98c,-.12,.33);box(.035,1.65,.04,1.03,0xd6b98c,.12,.33);break;
    case 'plant': cyl(.28,.36,.22,0x9a3412);{const m=new THREE.Mesh(new THREE.SphereGeometry(.55,12,10),mat(0x27834a));m.position.y=.95;m.scale.set(.8,1.25,.8);g.add(m);}break;
    case 'pool': {const water=new THREE.Mesh(new THREE.BoxGeometry(4.2,.12,2.6),new THREE.MeshPhysicalMaterial({color:0x38bdf8,roughness:.12,transparent:true,opacity:.82}));water.position.y=.08;g.add(water);const rim=mat(0xe2e8f0);for(const [x,z,w,d] of [[0,-1.35,4.5,.16],[0,1.35,4.5,.16],[-2.17,0,.16,2.8],[2.17,0,.16,2.8]] as number[][]){const m=new THREE.Mesh(new THREE.BoxGeometry(w,.18,d),rim);m.position.set(x,.09,z);g.add(m);}break;}
    case 'tree': cyl(.13,1,.5,0x7c4a25);{const m=new THREE.Mesh(new THREE.SphereGeometry(.85,10,8),mat(0x2f855a));m.position.y=1.75;g.add(m);}break;
    case 'garage': box(3.1,2.3,3.0,1.15,0xe2e8f0);box(2.3,1.55,.08,.82,0x475569,0,1.52);box(3.25,.18,3.15,2.32,0x334155);break;
    case 'flowerbed': box(2.2,.18,.8,.1,0x8b5a2b);for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),mat([0xe879f9,0xfacc15,0xf472b6][i%3]));m.position.set(-.82+i*.32,.34,0);g.add(m);}break;
  }
  const hit=new THREE.Mesh(new THREE.BoxGeometry(item.type==='pool'?4.6:2.5,2.8,item.type==='pool'?3:2.5),new THREE.MeshBasicMaterial({visible:false}));hit.position.y=1;hit.userData.itemId=item.id;g.add(hit);
  return g;
}

export const PropertyStudioModal: React.FC<Props> = ({projectId,propertyName,balance,onCharge,onClose}) => {
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const sceneRef=useRef<THREE.Scene|null>(null);
  const cameraRef=useRef<THREE.PerspectiveCamera|null>(null);
  const rendererRef=useRef<THREE.WebGLRenderer|null>(null);
  const groupsRef=useRef<Map<string,THREE.Group>>(new Map());
  const planeRef=useRef<THREE.Mesh|null>(null);
  const raycaster=useRef(new THREE.Raycaster());
  const pointer=useRef(new THREE.Vector2());
  const dragRef=useRef<{id:string;active:boolean}|null>(null);
  const [mode,setMode]=useState<StudioMode>('interior');
  const [items,setItems]=useState<StudioItem[]>([]);
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const [notice,setNotice]=useState('');
  const [balanceNow,setBalanceNow]=useState(balance);
  const selected=items.find(i=>i.id===selectedId)??null;
  const storageKey='digivora-studio-v1:'+projectId;

  useEffect(()=>{try{const raw=localStorage.getItem(storageKey);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setItems(parsed.filter((x:any)=>x&&typeof x.id==='string'&&CATALOG.some(c=>c.type===x.type)));}}catch{setNotice('Sauvegarde déco illisible : une nouvelle scène est prête.');}},[storageKey]);
  useEffect(()=>{try{localStorage.setItem(storageKey,JSON.stringify(items));}catch{setNotice('Stockage saturé : exportez vos sauvegardes.');}},[items,storageKey]);

  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas)return;
    const scene=new THREE.Scene();scene.background=new THREE.Color(mode==='interior'?0xdce6ee:0xb9d7ee);
    const camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(8,7,10);camera.lookAt(0,0,0);
    const renderer=new THREE.WebGLRenderer({canvas,antialias:window.devicePixelRatio<2,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    scene.add(new THREE.HemisphereLight(0xffffff,0x64748b,2));
    const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(5,10,6);sun.castShadow=true;scene.add(sun);
    const floor=new THREE.Mesh(new THREE.BoxGeometry(12,.18,9),new THREE.MeshStandardMaterial({color:mode==='interior'?0xc9b9a1:0x6b9b5b,roughness:.9}));floor.position.y=-.1;floor.receiveShadow=true;scene.add(floor);
    if(mode==='interior'){
      const wallMat=new THREE.MeshStandardMaterial({color:0xf1eee7,roughness:.95});
      const back=new THREE.Mesh(new THREE.BoxGeometry(12,3.4,.16),wallMat);back.position.set(0,1.6,-4.45);scene.add(back);
      const left=new THREE.Mesh(new THREE.BoxGeometry(.16,3.4,9),wallMat);left.position.set(-5.95,1.6,0);scene.add(left);
      const windowGlass=new THREE.Mesh(new THREE.BoxGeometry(2.1,1.35,.06),new THREE.MeshStandardMaterial({color:0x93c5fd,metalness:.15,roughness:.15}));windowGlass.position.set(2.9,2,-4.34);scene.add(windowGlass);
      for(const x of [1.8,4]){const frame=new THREE.Mesh(new THREE.BoxGeometry(.07,1.5,.08),new THREE.MeshStandardMaterial({color:0xffffff}));frame.position.set(x,2,-4.29);scene.add(frame);}
      const rug=new THREE.Mesh(new THREE.BoxGeometry(4.2,.035,2.7),new THREE.MeshStandardMaterial({color:0xc9a77b}));rug.position.set(0,.015,0);scene.add(rug);
    }else{
      const path=new THREE.Mesh(new THREE.BoxGeometry(2.2,.03,9),new THREE.MeshStandardMaterial({color:0xd6c6a8}));path.position.set(3,.01,0);scene.add(path);
      const hedgeMat=new THREE.MeshStandardMaterial({color:0x28734a});
      for(const x of [-5.2,5.2]){const hedge=new THREE.Mesh(new THREE.BoxGeometry(.5,.75,8),hedgeMat);hedge.position.set(x,.35,0);scene.add(hedge);}
    }
    const grid=new THREE.GridHelper(12,24,0x64748b,0x94a3b8);grid.position.y=.012;scene.add(grid);
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(12,9),new THREE.MeshBasicMaterial({visible:false,side:THREE.DoubleSide}));plane.rotation.x=-Math.PI/2;plane.position.y=.025;scene.add(plane);
    planeRef.current=plane;sceneRef.current=scene;cameraRef.current=camera;rendererRef.current=renderer;
    const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(h,1);camera.updateProjectionMatrix();};
    resize();const observer=new ResizeObserver(resize);observer.observe(canvas);
    let frame=0;const animate=()=>{frame=requestAnimationFrame(animate);renderer.render(scene,camera);};animate();
    return()=>{cancelAnimationFrame(frame);observer.disconnect();groupsRef.current.clear();renderer.dispose();scene.clear();};
  },[mode]);

  useEffect(()=>{
    const scene=sceneRef.current;if(!scene)return;
    groupsRef.current.forEach(g=>scene.remove(g));groupsRef.current.clear();
    items.filter(i=>(mode==='interior'?['sofa','bed','table','chair','lamp','wardrobe','plant']:['pool','tree','garage','flowerbed']).includes(i.type)).forEach(i=>{const g=makeFurniture(i);scene.add(g);groupsRef.current.set(i.id,g);});
  },[items,mode]);

  const addItem=useCallback((type:ItemType)=>{
    const def=CATALOG.find(c=>c.type===type);if(!def)return;
    if(balanceNow<def.price){setNotice('Capital insuffisant pour cet équipement.');return;}
    if(!onCharge(def.price,'Aménagement · '+def.label)){setNotice('Achat refusé : vérifiez votre solde.');return;}
    setBalanceNow(v=>v-def.price);
    const item={id:'deco_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,6),type,x:(Math.random()-.5)*3,z:(Math.random()-.5)*2.5,rotation:0};
    setItems(v=>[...v,item]);setSelectedId(item.id);setNotice(def.label+' ajouté à la propriété.');
  },[balanceNow,onCharge]);

  const updateSelected=(patch:Partial<StudioItem>)=>setItems(prev=>prev.map(i=>i.id===selectedId?{...i,...patch}:i));
  const rotate=()=>{if(selected)updateSelected({rotation:(selected.rotation+Math.PI/4)%(Math.PI*2)});};
  const remove=()=>{if(selected)setItems(v=>v.filter(i=>i.id!==selected.id));setSelectedId(null);};
  const move=(dx:number,dz:number)=>{if(selected)updateSelected({x:THREE.MathUtils.clamp(selected.x+dx,-5.1,5.1),z:THREE.MathUtils.clamp(selected.z+dz,-3.6,3.6)});};

  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas)return;
    const onDown=(e:PointerEvent)=>{const camera=cameraRef.current,scene=sceneRef.current,plane=planeRef.current;if(!camera||!scene||!plane)return;
      const rect=canvas.getBoundingClientRect();pointer.current.set(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster.current.setFromCamera(pointer.current,camera);
      const hits=raycaster.current.intersectObjects(Array.from(groupsRef.current.values()),true);
      const hit=hits.find(h=>h.object.userData.itemId||h.object.parent?.userData.itemId);
      const id=hit?.object.userData.itemId||hit?.object.parent?.userData.itemId;
      if(id){setSelectedId(id);dragRef.current={id,active:true};canvas.setPointerCapture(e.pointerId);}
    };
    const onMove=(e:PointerEvent)=>{if(!dragRef.current?.active)return;const camera=cameraRef.current,plane=planeRef.current;if(!camera||!plane)return;
      const rect=canvas.getBoundingClientRect();pointer.current.set(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster.current.setFromCamera(pointer.current,camera);const hit=raycaster.current.intersectObject(plane)[0];if(!hit)return;
      const p=hit.point;setItems(prev=>prev.map(i=>i.id===dragRef.current?.id?{...i,x:THREE.MathUtils.clamp(p.x,-5.1,5.1),z:THREE.MathUtils.clamp(p.z,-3.6,3.6)}:i));
    };
    const onUp=()=>{if(dragRef.current)dragRef.current.active=false;};
    canvas.addEventListener('pointerdown',onDown);canvas.addEventListener('pointermove',onMove);canvas.addEventListener('pointerup',onUp);canvas.addEventListener('pointercancel',onUp);
    return()=>{canvas.removeEventListener('pointerdown',onDown);canvas.removeEventListener('pointermove',onMove);canvas.removeEventListener('pointerup',onUp);canvas.removeEventListener('pointercancel',onUp);};
  },[mode]);

  const catalog=useMemo(()=>CATALOG.filter(c=>c.mode===mode),[mode]);
  const spendTotal=items.reduce((sum,i)=>sum+(CATALOG.find(c=>c.type===i.type)?.price??0),0);
  const modeName=mode==='interior'?'Décoration intérieure':'Aménagement extérieur';

  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#020817]/90 p-2 sm:p-5">
    <section className="flex h-[min(94vh,900px)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/50 bg-[#f8fafc] text-slate-900 shadow-2xl">
      <header className="flex items-center justify-between gap-3 bg-[#0A1628] px-4 py-3 text-white">
        <div className="min-w-0"><div className="text-[10px] font-bold uppercase tracking-[.2em] text-[#F5C451]">DIGIVORA PROPERTY STUDIO</div><h2 className="truncate text-base font-extrabold sm:text-lg">{propertyName} · {modeName}</h2></div>
        <button onClick={onClose} className="rounded-lg p-2 hover:bg-white/10" aria-label="Fermer"><X size={20}/></button>
      </header>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2">
        <button onClick={()=>setMode('interior')} className={`rounded-lg px-3 py-2 text-xs font-bold ${mode==='interior'?'bg-[#0A1628] text-[#F5C451]':'bg-slate-100 text-slate-700'}`}>Intérieur</button>
        <button onClick={()=>setMode('exterior')} className={`rounded-lg px-3 py-2 text-xs font-bold ${mode==='exterior'?'bg-[#0A1628] text-[#F5C451]':'bg-slate-100 text-slate-700'}`}>Extérieur</button>
        <button onClick={()=>{const c=cameraRef.current;if(c){c.position.applyAxisAngle(new THREE.Vector3(0,1,0),Math.PI/6);c.lookAt(0,0,0);}}} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700">Tourner la vue ↻</button>
        <button onClick={()=>{const c=cameraRef.current;if(c){c.position.multiplyScalar(.86);c.lookAt(0,0,0);}}} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700">Zoom +</button>
        <button onClick={()=>{const c=cameraRef.current;if(c){c.position.multiplyScalar(1.16);c.lookAt(0,0,0);}}} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700">Zoom −</button>
        <span className="ml-auto text-xs font-bold text-emerald-700">Solde : {balanceNow.toLocaleString('fr-FR')} Coins</span>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[1fr_280px]">
        <div className="relative min-h-[300px] bg-slate-200"><canvas ref={canvasRef} className="h-full min-h-[300px] w-full touch-none"/>
          <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-white/90 px-3 py-2 text-[10px] font-semibold text-slate-600 shadow">Glissez un objet pour le déplacer · Sélectionnez-le pour le modifier</div>
        </div>
        <aside className="flex min-h-0 flex-col border-t border-slate-200 bg-white md:border-l md:border-t-0">
          <div className="border-b border-slate-100 p-3"><h3 className="text-xs font-extrabold">Catalogue</h3><p className="mt-1 text-[10px] text-slate-500">Les achats sont débités de votre entreprise.</p></div>
          <div className="grid grid-cols-2 gap-2 overflow-y-auto p-3 md:grid-cols-1">
            {catalog.map(c=><button key={c.type} onClick={()=>addItem(c.type)} className="flex items-center gap-2 rounded-xl border border-slate-200 p-2 text-left hover:border-[#D4AF37] hover:bg-amber-50"><span className="rounded-lg bg-slate-100 p-2"><c.icon size={16}/></span><span className="min-w-0"><span className="block text-[11px] font-bold">{c.label}</span><span className="block text-[10px] text-amber-700">{c.price.toLocaleString('fr-FR')} Coins</span></span></button>)}
          </div>
          <div className="mt-auto space-y-2 border-t border-slate-200 p-3">
            <div className="flex justify-between text-[11px]"><span className="text-slate-500">Investissement déco</span><b>{spendTotal.toLocaleString('fr-FR')} Coins</b></div>
            {selected&&<><div className="text-[10px] font-bold text-slate-600">Objet sélectionné : {CATALOG.find(c=>c.type===selected.type)?.label}</div><div className="grid grid-cols-3 gap-1"><button onClick={()=>move(-.35,0)} className="rounded-lg bg-slate-100 py-2 text-xs font-bold">←</button><button onClick={rotate} className="flex items-center justify-center gap-1 rounded-lg bg-slate-100 py-2 text-xs font-bold"><RotateCw size={13}/> Tourner</button><button onClick={()=>move(.35,0)} className="rounded-lg bg-slate-100 py-2 text-xs font-bold">→</button><button onClick={()=>move(0,-.35)} className="rounded-lg bg-slate-100 py-2 text-xs font-bold">↑</button><button onClick={()=>move(0,.35)} className="rounded-lg bg-slate-100 py-2 text-xs font-bold">↓</button><button onClick={remove} className="flex items-center justify-center gap-1 rounded-lg bg-rose-50 py-2 text-xs font-bold text-rose-700"><Trash2 size={13}/> Supprimer</button></div></>}
            <p className="min-h-8 text-[10px] text-slate-500">{notice||'La décoration est sauvegardée automatiquement sur cet appareil.'}</p>
            <button onClick={onClose} className="w-full rounded-xl bg-[#0A1628] py-3 text-xs font-bold text-[#F5C451]">Terminer l’aménagement</button>
          </div>
        </aside>
      </div>
    </section>
  </div>;
};
