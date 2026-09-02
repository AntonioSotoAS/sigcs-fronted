import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { KeyRoundIcon, EyeIcon, EyeOffIcon, Loader2, AlertCircleIcon } from "lucide-react"
import { useCambiarPasswordMutation } from "@/modules/usuario/api/usuarioApi"
import { useAppDispatch } from "@/store/hooks"
import { updateUser } from "@/modules/auth/store/authSlice"
import toast from "react-hot-toast"

interface CambiarPasswordModalProps {
  open: boolean;
}

export function CambiarPasswordModal({ open }: CambiarPasswordModalProps) {
  const dispatch = useAppDispatch();
  const [cambiarPassword, { isLoading }] = useCambiarPasswordMutation();

  const [passwordActual, setPasswordActual] = useState("");
  const [nuevoPassword, setNuevoPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");

  const [showActual, setShowActual] = useState(false);
  const [showNuevo, setShowNuevo] = useState(false);
  const [showConfirmar, setShowConfirmar] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!passwordActual.trim()) {
      setErrorMsg("Ingrese su contraseña actual (su número de DNI).");
      return;
    }

    if (nuevoPassword.length < 6) {
      setErrorMsg("La nueva contraseña debe tener al menos 6 caracteres.");
      return;
    }

    if (nuevoPassword !== confirmarPassword) {
      setErrorMsg("La nueva contraseña y la confirmación no coinciden.");
      return;
    }

    try {
      await cambiarPassword({
        passwordActual: passwordActual.trim(),
        nuevoPassword: nuevoPassword.trim(),
      }).unwrap();

      toast.success("¡Contraseña actualizada exitosamente!");
      dispatch(updateUser({ debeCambiarPassword: false }));
    } catch (err: any) {
      console.error("Error al cambiar contraseña:", err);
      const apiMessage = err?.data?.message || "La contraseña actual es incorrecta o hubo un problema al actualizar.";
      setErrorMsg(apiMessage);
    }
  };

  return (
    <Dialog open={open}>
      <DialogContent
        className="sm:max-w-md"
        showCloseButton={false}
      >
        <DialogHeader className="space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
            <KeyRoundIcon className="h-6 w-6" />
          </div>
          <DialogTitle className="text-center text-xl font-bold">
            Cambio Obligatorio de Contraseña
          </DialogTitle>
          <DialogDescription className="text-center text-slate-600 dark:text-slate-400 text-sm">
            Tu contraseña ha sido reseteada. Por razones de seguridad, debes ingresar tu contraseña actual (tu número de DNI) y definir una nueva contraseña para continuar.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {errorMsg && (
            <div className="flex items-center gap-2 p-3 rounded-md bg-destructive/10 text-destructive text-sm font-medium border border-destructive/20">
              <AlertCircleIcon className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="passwordActual" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Contraseña Actual (DNI)
            </Label>
            <div className="relative">
              <Input
                id="passwordActual"
                type={showActual ? "text" : "password"}
                placeholder="Ingrese su DNI"
                value={passwordActual}
                onChange={(e) => setPasswordActual(e.target.value)}
                disabled={isLoading}
                required
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-muted-foreground"
                onClick={() => setShowActual(!showActual)}
              >
                {showActual ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="nuevoPassword" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Nueva Contraseña
            </Label>
            <div className="relative">
              <Input
                id="nuevoPassword"
                type={showNuevo ? "text" : "password"}
                placeholder="Mínimo 6 caracteres"
                value={nuevoPassword}
                onChange={(e) => setNuevoPassword(e.target.value)}
                disabled={isLoading}
                required
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-muted-foreground"
                onClick={() => setShowNuevo(!showNuevo)}
              >
                {showNuevo ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmarPassword" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Confirmar Nueva Contraseña
            </Label>
            <div className="relative">
              <Input
                id="confirmarPassword"
                type={showConfirmar ? "text" : "password"}
                placeholder="Repita la nueva contraseña"
                value={confirmarPassword}
                onChange={(e) => setConfirmarPassword(e.target.value)}
                disabled={isLoading}
                required
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-muted-foreground"
                onClick={() => setShowConfirmar(!showConfirmar)}
              >
                {showConfirmar ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              className="w-full bg-red-700 hover:bg-red-800 text-white font-semibold h-10 gap-2"
              disabled={isLoading}
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              Guardar Nueva Contraseña
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
