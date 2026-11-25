/// <reference types="react/experimental" />
import { ViewTransition } from "react";

/** Cambio de página: un láser recorre la pantalla y va dejando la página nueva (los estilos están en globals.css). */
export default function PublicTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="laser" exit="laser" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
