import type { ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft } from "lucide-react";
import { DialogPortal } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ChassisScreen } from "./ChassisScreen";
import type { StepPosition } from "./ThermalProfile";
import type { Program } from "@/lib/pcr/types";
import { useTr } from "@/lib/i18n/tr";

/** Presentation-only editor of the exercise draft, never the active instrument. */
export function ExerciseChassis({ program, selected, onSelect, onTemperature, onTime, onCycles, children }: {
  program: Program;
  selected: StepPosition;
  onSelect: (pos: StepPosition) => void;
  onTemperature: (pos: StepPosition) => void;
  onTime: (pos: StepPosition) => void;
  onCycles: (si: number) => void;
  children: ReactNode;
}) {
  const tr = useTr();
  return <DialogPortal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-background" />
    <DialogPrimitive.Content aria-describedby={undefined} className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-background p-2 touch-pan-y sm:p-6">
      <div className="mx-auto flex h-[calc(100dvh-1rem)] min-h-[560px] max-h-[920px] w-full max-w-6xl flex-col rounded-[2rem] border border-border bg-secondary p-3 shadow-2xl sm:h-[calc(100dvh-3rem)] sm:p-6">
        <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-2">
          <DialogPrimitive.Title className="font-display text-lg font-bold sm:text-xl">T5000 <span className="font-normal text-muted-foreground">{tr("Modo chasis")}</span></DialogPrimitive.Title>
          <DialogPrimitive.Close asChild><Button variant="outline" className="h-12"><ChevronLeft />{tr("Volver al ejercicio")}</Button></DialogPrimitive.Close>
        </div>
        <div className="flex flex-1 flex-col overflow-hidden rounded-md border-[10px] border-panel-raised bg-screen text-screen-foreground shadow-inner">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-screen-bar px-3 py-2 text-xs text-screen-bar-foreground"><span className="min-w-0 break-words">{program.name}</span><span>{tr("LISTO PARA PROGRAMAR")}</span></div>
          <div className="flex flex-wrap items-center gap-3 border-b border-screen-bar/40 bg-screen-column px-3 py-2 text-sm font-semibold"><span>{tr("Volumen de muestra")}: {program.sampleVolume ?? 25} µL</span><span>{tr("Tapa calefactada")}: {program.lidTemp} °C</span></div>
          <div className="min-h-[360px] flex-1"><ChassisScreen program={program} selected={selected} locked={false} onSelect={onSelect} onTemperature={onTemperature} onTime={onTime} onCycles={onCycles} /></div>
          <div className="bg-screen-bar px-3 py-3 text-sm text-screen-bar-foreground">{tr("Toca las temperaturas, los tiempos o GOTO para configurar el ejercicio.")}</div>
        </div>
      </div>
      {children}
    </DialogPrimitive.Content>
  </DialogPortal>;
}