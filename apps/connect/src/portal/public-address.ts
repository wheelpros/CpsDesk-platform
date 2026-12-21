import { BlockList, isIP } from "node:net";

const reserved = new BlockList();
for (const subnet of [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "168.63.129.16/32", // Azure platform virtual IP
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.88.99.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/3",
  "2001::/23",
  "2001:db8::/32",
  "2002::/16",
  "3fff::/20",
]) {
  const [network, bits] = subnet.split("/");
  reserved.addSubnet(network!, Number(bits), network!.includes(":") ? "ipv6" : "ipv4");
}
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");
export function publicAddress(address: string) {
  if (isIP(address) === 4) return !reserved.check(address, "ipv4");
  return (
    isIP(address) === 6 &&
    !address.includes("%") &&
    globalV6.check(address, "ipv6") &&
    !reserved.check(address, "ipv6")
  );
}
