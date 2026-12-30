/**
 * Settings were named NEXUS_* before the NEXUSENA rename. Installed services and
 * hosted projects may still set the old name, so it is read when the new one is
 * absent. A new name that is set always wins, even when it is empty.
 * @param {string} name A NEXUSENA_* variable name.
 * @param {Record<string, string | undefined>} [env]
 * @returns {string | undefined}
 */
export function readSetting(name, env = process.env) {
  return env[name] ?? env[name.replace(/^NEXUSENA_/, 'NEXUS_')];
}
