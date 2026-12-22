import { lookup } from "node:dns";
import { Agent } from "undici";
import { publicAddress } from "../../../pure/public-address";

// Validate the addresses returned to the socket itself, avoiding a second DNS lookup.
const dispatcher = new Agent({
  connect: {
    lookup(host, options, done): void {
      lookup(host, { ...options, all: true }, (error, addresses) => {
        if (error) return done(error, []);
        if (!addresses.length || !addresses.every(({ address }) => publicAddress(address))) {
          return done(new Error("A public model address is required"), []);
        }
        if (options.all) return done(null, addresses);
        done(null, addresses[0].address, addresses[0].family);
      });
    },
  },
});

export function modelTransport(publicOnly?: boolean): { dispatcher?: Agent } {
  return publicOnly ? { dispatcher } : {};
}
