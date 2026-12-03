import type { Metric, TextSpec } from "./types";

const ipToInt = (ip: string) => {
  const parts = ip.trim().split(".");
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)) throw new Error(`Not an IPv4 address: ${ip}`);
  return parts.reduce((total, part) => total * 256 + Number(part), 0);
};
const intToIp = (value: number) => [24, 16, 8, 0].map((shift) => Math.floor(value / 2 ** shift) % 256).join(".");

function parseCidr(cidr: string) {
  const [ip, bits = "32"] = cidr.trim().split("/");
  const prefix = Number(bits);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) throw new Error("Prefix must be 0 to 32");
  const size = 2 ** (32 - prefix);
  const network = Math.floor(ipToInt(ip) / size) * size;
  return { network, prefix, size };
}

export function splitSubnet(cidr: string, newPrefix: number, limit = 1024) {
  const { network, prefix, size } = parseCidr(cidr);
  if (newPrefix < prefix || newPrefix > 32) throw new Error(`The new prefix must be between /${prefix} and /32`);
  const childSize = 2 ** (32 - newPrefix);
  const count = size / childSize;
  const rows: string[][] = [];
  for (let index = 0; index < Math.min(count, limit); index += 1) {
    const start = network + index * childSize;
    const end = start + childSize - 1;
    const hosts = newPrefix >= 31 ? childSize : childSize - 2;
    rows.push([`${intToIp(start)}/${newPrefix}`, intToIp(newPrefix >= 31 ? start : start + 1), intToIp(newPrefix >= 31 ? end : end - 1), intToIp(end), String(hosts)]);
  }
  return { rows, count };
}

export function rangeToCidrs(startIp: string, endIp: string) {
  let start = ipToInt(startIp);
  const end = ipToInt(endIp);
  if (start > end) throw new Error("The start address is after the end address");
  const blocks: string[] = [];
  while (start <= end) {
    let size = 1;
    while (start % (size * 2) === 0 && start + size * 2 - 1 <= end) size *= 2;
    blocks.push(`${intToIp(start)}/${32 - Math.log2(size)}`);
    start += size;
  }
  return blocks;
}

function expandIpv6(address: string): number[] {
  let value = address.trim().toLowerCase();
  const v4 = value.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) {
    const int = ipToInt(v4[1]);
    value = value.slice(0, -v4[1].length) + `${Math.floor(int / 65536).toString(16)}:${(int % 65536).toString(16)}`;
  }
  const halves = value.split("::");
  if (halves.length > 2) throw new Error("Only one :: is allowed");
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - tail.length;
  if ((halves.length === 1 && missing !== 0) || missing < 0) throw new Error("An IPv6 address has eight groups");
  const groups = [...head, ...Array.from({ length: halves.length === 2 ? missing : 0 }, () => "0"), ...tail];
  if (groups.some((group) => !/^[0-9a-f]{1,4}$/.test(group))) throw new Error("Each group is 1 to 4 hex digits");
  return groups.map((group) => parseInt(group, 16));
}

export function compressIpv6(groups: number[]) {
  let bestStart = -1;
  let bestLength = 0;
  for (let index = 0; index < 8; ) {
    if (groups[index] !== 0) {
      index += 1;
      continue;
    }
    let end = index;
    while (end < 8 && groups[end] === 0) end += 1;
    if (end - index > bestLength && end - index > 1) {
      bestStart = index;
      bestLength = end - index;
    }
    index = end;
  }
  const hex = groups.map((group) => group.toString(16));
  if (bestStart < 0) return hex.join(":");
  return `${hex.slice(0, bestStart).join(":")}::${hex.slice(bestStart + bestLength).join(":")}`;
}

function ipv6Type(groups: number[]) {
  const first = groups[0];
  if (groups.every((group) => group === 0)) return "unspecified";
  if (groups.slice(0, 7).every((group) => group === 0) && groups[7] === 1) return "loopback";
  if (groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff) return "ipv4Mapped";
  if ((first & 0xffc0) === 0xfe80) return "linkLocal";
  if ((first & 0xfe00) === 0xfc00) return "uniqueLocal";
  if ((first & 0xff00) === 0xff00) return "multicast";
  if (first === 0x2001 && groups[1] === 0x0db8) return "documentation";
  if ((first & 0xe000) === 0x2000) return "globalUnicast";
  return "reserved";
}

const PERMISSIONS = ["r", "w", "x"];

export function parseChmod(input: string) {
  const value = input.trim();
  if (/^[0-7]{3,4}$/.test(value)) {
    const digits = value.padStart(4, "0").split("").map(Number);
    return { special: digits[0], modes: digits.slice(1) };
  }
  const symbolic = value.replace(/^[-dl]/, "");
  if (/^[rwxsStT-]{9}$/.test(symbolic)) {
    const modes = [0, 1, 2].map((group) =>
      PERMISSIONS.reduce((sum, flag, index) => {
        const char = symbolic[group * 3 + index];
        return sum + (char === flag || (index === 2 && /[sStT]/.test(char) && char === char.toLowerCase()) ? 2 ** (2 - index) : 0);
      }, 0)
    );
    const special = (/[sS]/.test(symbolic[2]) ? 4 : 0) + (/[sS]/.test(symbolic[5]) ? 2 : 0) + (/[tT]/.test(symbolic[8]) ? 1 : 0);
    return { special, modes };
  }
  throw new Error("Use octal like 755 or symbols like rwxr-xr-x");
}

export function symbolicChmod(special: number, modes: number[]) {
  return modes
    .map((mode, group) =>
      PERMISSIONS.map((flag, index) => {
        const on = (mode & (2 ** (2 - index))) !== 0;
        if (index === 2 && group < 2 && special & (group === 0 ? 4 : 2)) return on ? "s" : "S";
        if (index === 2 && group === 2 && special & 1) return on ? "t" : "T";
        return on ? flag : "-";
      }).join("")
    )
    .join("");
}

export const NET_SPECS: TextSpec[] = [
  {
    slug: "subnet-splitter",
    icon: "Network",
    group: "ip",
    sample: "10.0.0.0/24",
    preview: "table",
    options: [{ id: "newPrefix", type: "number", value: 26, min: 1, max: 32 }],
    run: (input, options, { label }) => {
      if (!input.trim()) return "";
      const { rows, count } = splitSubnet(input, Number(options.newPrefix));
      return {
        kind: "table",
        head: [label("col.subnet"), label("col.first"), label("col.last"), label("col.broadcast"), label("col.hosts")],
        rows: count > rows.length ? [...rows, [`+${count - rows.length}`, "", "", "", ""]] : rows
      };
    }
  },
  {
    slug: "ip-range-to-cidr",
    icon: "Brackets",
    group: "ip",
    sample: "",
    input: false,
    preview: "chips",
    options: [
      { id: "start", type: "text", value: "192.168.1.10" },
      { id: "end", type: "text", value: "192.168.1.70" }
    ],
    run: (_input, options) => {
      const blocks = rangeToCidrs(String(options.start), String(options.end));
      return { kind: "text", text: blocks.join("\n"), meta: [["blocks", blocks.length]] };
    }
  },
  {
    slug: "ipv6-calculator",
    icon: "Globe",
    group: "ip",
    sample: "2001:db8:85a3::8a2e:370:7334/64",
    preview: "kv",
    run: (input, _options, { label }) => {
      if (!input.trim()) return "";
      const [address, bits] = input.trim().split("/");
      const groups = expandIpv6(address);
      const prefix = bits === undefined ? 128 : Number(bits);
      if (!Number.isInteger(prefix) || prefix < 0 || prefix > 128) throw new Error("Prefix must be 0 to 128");
      const masked = groups.map((group, index) => {
        const keep = Math.max(0, Math.min(16, prefix - index * 16));
        const mask = keep === 0 ? 0 : (0xffff << (16 - keep)) & 0xffff;
        return group & mask;
      });
      const last = masked.map((group, index) => {
        const keep = Math.max(0, Math.min(16, prefix - index * 16));
        return group | (0xffff >> keep);
      });
      const metrics: Metric[] = [
        ["compressed", compressIpv6(groups)],
        ["expanded", groups.map((group) => group.toString(16).padStart(4, "0")).join(":")],
        ["network", `${compressIpv6(masked)}/${prefix}`],
        ["rangeEnd", compressIpv6(last)],
        ["type", label(`v6.${ipv6Type(groups)}`)],
        ["addresses", prefix >= 64 ? (BigInt(2) ** BigInt(128 - prefix)).toString() : `2^${128 - prefix}`]
      ];
      return { kind: "stats", metrics };
    }
  },
  {
    slug: "ip-converter",
    icon: "Binary",
    group: "ip",
    sample: "192.168.1.10",
    preview: "kv",
    run: (input) => {
      if (!input.trim()) return "";
      const value = /^\d+$/.test(input.trim()) ? Number(input.trim()) : ipToInt(input);
      if (!Number.isInteger(value) || value < 0 || value > 4294967295) throw new Error("Out of the IPv4 range");
      const ip = intToIp(value);
      const octets = ip.split(".").map(Number);
      return {
        kind: "stats",
        metrics: [
          ["ipv4", ip],
          ["decimal", String(value)],
          ["hex", `0x${value.toString(16).toUpperCase().padStart(8, "0")}`],
          ["binary", octets.map((octet) => octet.toString(2).padStart(8, "0")).join(".")],
          ["mapped", `::ffff:${ip}`]
        ]
      };
    }
  },
  {
    slug: "chmod-calculator",
    icon: "KeyRound",
    group: "ip",
    sample: "755",
    preview: "kv",
    run: (input, _options, { label }) => {
      if (!input.trim()) return "";
      const { special, modes } = parseChmod(input);
      const octal = `${special ? special : ""}${modes.join("")}`;
      const who = ["owner", "group", "others"];
      return {
        kind: "stats",
        metrics: [
          ["octal", octal],
          ["symbolic", symbolicChmod(special, modes)],
          ["command", `chmod ${octal} file`],
          ...modes.map((mode, index): Metric => [
            who[index],
            PERMISSIONS.filter((_, bit) => mode & (2 ** (2 - bit))).map((flag) => label(`perm.${flag}`)).join(", ") || label("perm.none")
          ])
        ]
      };
    }
  }
];
