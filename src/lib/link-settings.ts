import type { LinkSetting } from "@/data/types";

// Columns ⇄ LinkSetting. A setting left at the default (automatic, nothing
// picked) is omitted from the domain object so existing data round-trips
// unchanged.
export function columnsToLinkSetting(auto: boolean, picks: string[]): LinkSetting | undefined {
  return auto && picks.length === 0 ? undefined : { auto, picks };
}

export function linkSettingOrDefault(setting: LinkSetting | undefined): LinkSetting {
  return setting ?? { auto: true, picks: [] };
}
