import { Outlet, Link } from 'react-router-dom';
import { useAppSelector } from '@/store/hooks';
import { esSuperadmin } from '@/modules/auth/utils/es-superadmin';
export function RequireSuperadmin() {
    const user = useAppSelector(s => s.auth.user);
    return esSuperadmin(user) ? <Outlet /> : <div className="p-6 space-y-3"><p>Esta pantalla requiere administración global.</p><Link to="/inicio" className="underline">Volver al inicio</Link></div>;
}
