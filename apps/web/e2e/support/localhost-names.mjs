import dns from "node:dns";

/*
 * Browsers know that every name under .localhost is this machine; Node asks the
 * operating system, and not every one agrees. Loaded into the servers that call
 * another test site by its name.
 */
const { lookup } = dns;
dns.lookup = (hostname, ...rest) =>
  lookup(hostname.endsWith(".localhost") ? "localhost" : hostname, ...rest);
