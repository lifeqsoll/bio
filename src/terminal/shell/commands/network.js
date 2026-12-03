import { defineCommand, fail, localeOf } from "./shared.js";

const NETWORK_NOTICE = "SIMULATED NETWORK VIEW · no host interfaces or external connections are queried.\n";

function virtualIp(args) {
  const action = args[0] ?? "addr";
  if (["addr", "address", "a"].includes(action)) return `${NETWORK_NOTICE}1: lo: <LOOPBACK,UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: copland0: <VIRTUAL,UP> mtu 1500\n    inet 192.0.2.44/24 scope global copland0\n`;
  if (["link", "l"].includes(action)) return `${NETWORK_NOTICE}1: lo: LOOPBACK state UNKNOWN\n2: copland0: VIRTUAL state UP\n`;
  if (["route", "r"].includes(action)) return `${NETWORK_NOTICE}default dev copland0 proto virtual scope link\n192.0.2.0/24 dev copland0 proto virtual scope link\n`;
  return null;
}

function runIp({ args }) {
  const output = virtualIp(args);
  return output ? { stdout: output } : fail("ip: supported forms are addr, link, and route in this simulated view", 2);
}

function runSs({ args }) {
  const mode = args.includes("-t") ? "tcp" : args.includes("-u") ? "udp" : "socket";
  return { stdout: `${NETWORK_NOTICE}State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process\nNo ${mode} endpoints are registered by the Copland demo.\n` };
}

function runNetworkctl({ args, session, services }) {
  const locale = localeOf(session, services);
  const action = args[0] ?? "status";
  if (["list", "--no-pager"].includes(action)) return { stdout: `${NETWORK_NOTICE}IDX LINK       TYPE     OPERATIONAL SETUP\n  1 lo         loopback carrier     configured\n  2 copland0   virtual  routable     configured\n` };
  if (action === "status") return { stdout: locale === "ru"
    ? `${NETWORK_NOTICE}Ссылка Copland: симулированная\nИнтерфейс: copland0\nПоиск внешних адресов отключён.\n`
    : `${NETWORK_NOTICE}Copland link: simulated\nInterface: copland0\nExternal address discovery is disabled.\n` };
  return fail("networkctl: supported forms are status and list", 2);
}

export function createNetworkCommands() {
  return [
    defineCommand("ip", "network", { en: "ip [addr|link|route] · Inspect the simulated Copland interface", ru: "ip [addr|link|route] · Просмотреть симулированный интерфейс Copland" }, runIp, { flags: ["addr", "link", "route"] }),
    defineCommand("ss", "network", { en: "ss [-t|-u] · Show only registered virtual endpoints", ru: "ss [-t|-u] · Показать только зарегистрированные виртуальные конечные точки" }, runSs, { flags: ["-t", "-u", "-l", "-n"] }),
    defineCommand("networkctl", "network", { en: "networkctl [status|list] · Show the local simulated link", ru: "networkctl [status|list] · Показать локальную симуляцию сети" }, runNetworkctl, { flags: ["status", "list"] }),
  ];
}
