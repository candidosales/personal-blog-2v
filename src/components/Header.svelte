<script lang="ts">
  import Home from "./icons/Home.svelte";
  import HomeSolid from "./icons/HomeSolid.svelte";
  import User from "./icons/User.svelte";
  import UserSolid from "./icons/UserSolid.svelte";
  import PencilSquare from "./icons/PencilSquare.svelte";
  import PencilSquareSolid from "./icons/PencilSquareSolid.svelte";
  import AdpList from "./icons/AdpList.svelte";
  import Presentation from "./icons/Presentation.svelte";
  import Sparkles from "./icons/Sparkles.svelte";
  import TabBar from "./TabBar.svelte";

  import { getLangFromUrl, useTranslations, useTranslatedPath } from "@i18n/utils";

  let { url }: { url: URL } = $props();

  const lang = getLangFromUrl(url);
  const t = useTranslations(lang);
  const translatePath = useTranslatedPath(lang);

  const tabs = [
    {
      href: translatePath("/"),
      label: t("menu.home"),
      targetBlank: false,
      icon: Home,
      activeIcon: HomeSolid,
    },
    {
      href: translatePath("/blog"),
      label: t("menu.blog"),
      targetBlank: false,
      icon: PencilSquare,
      activeIcon: PencilSquareSolid,
    },
    {
      href: translatePath("/about"),
      label: t("menu.about"),
      targetBlank: false,
      icon: User,
      activeIcon: UserSolid,
    },
  ];
  const more = [
    { href: translatePath("/ui-lab"), label: t("menu.lab"), targetBlank: false, icon: Sparkles },
    {
      href: translatePath("/presentations"),
      label: t("menu.presentations"),
      targetBlank: false,
      icon: Presentation,
    },
    {
      href: "https://adplist.org/mentors/candido-sales-gomes",
      label: t("menu.mentorship"),
      targetBlank: true,
      icon: AdpList,
    },
  ];
</script>

<div class="relative max-w-6xl mx-auto px-4 sm:px-6 mbs-20">
  <a href={tabs[0].href} class="inline-flex items-center h-[64px]">
    <span class="sr-only">Candido Sales</span>
    <img
      height="64"
      width="64"
      class="w-auto h-11 md:h-14 rounded-full profile-image"
      src="/me-2.webp"
      alt=""
    />
  </a>
</div>
<TabBar
  path={url.pathname}
  {tabs}
  {more}
  moreLabel={t("menu.more")}
  expandLabel={t("menu.expand")}
  soundLabel={t("menu.sound")}
  chat={{ href: translatePath("/chat"), label: t("chat.title") }}
/>
