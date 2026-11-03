import {Outlet,Link} from 'react-router-dom';
import {useAppSelector} from '@/store/hooks';
import {esSuperadmin} from '@/modules/auth/utils/es-superadmin';
import {gestionActivaId} from '@/modules/archivos/archivoLogic';
import {useGetVistasNavegacionQuery} from '@/modules/acceso-gestion/api/accesoGestionApi';
export function RequireVista({url}:{url:string}){
 const user=useAppSelector(s=>s.auth.user);const global=esSuperadmin(user);const gestionId=gestionActivaId();
 const q=useGetVistasNavegacionQuery(gestionId,{skip:global||!gestionId,refetchOnMountOrArgChange:true});
 if(global)return <Outlet/>;
 if(q.isError)return <p className="p-6">No se pudo validar tu vista. <button className="underline" onClick={()=>void q.refetch()}>Reintentar</button></p>;
 if(!q.currentData)return <p className="p-6">Validando vista asignada…</p>;
 return q.currentData.some(v=>v.url.replace(/\/+$/,'')===url)?<Outlet/>:<div className="p-6"><p>No tienes asignada esta vista.</p><Link to="/inicio" className="underline">Volver al inicio</Link></div>;
}
