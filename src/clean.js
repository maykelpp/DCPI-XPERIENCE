// Solo se conservan ajustes parciales por web (pausar o quitar el ritmo). Lo demás es de versiones antiguas.
self.dcpiClean = sites => Object.fromEntries(Object.entries(sites || {}).filter(([host, v]) =>
  host === "*" || (Object.keys(v).every(k => k === "enabled" || k === "beat") && (v.enabled === false || v.beat === false))));
