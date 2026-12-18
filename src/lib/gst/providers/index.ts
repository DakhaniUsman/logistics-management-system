import { GSTEnvironment } from "@/types/gst";
import { ManualGSTProvider } from "./manual-provider";
import { GSPGSTProvider, DirectGSTProvider } from "./gsp-provider";
import { GSTProvider } from "./types";

export * from "./types";
export { ManualGSTProvider, GSPGSTProvider, DirectGSTProvider };

/**
 * Server-side factory choosing the active GST adapter.
 * Never exposes GSP/Direct secrets to browser bundles.
 */
export function getServerGSTProvider(): {
  provider: GSTProvider;
  configuredEnv: GSTEnvironment;
  adapterType: "MANUAL" | "GSP" | "DIRECT";
  credentialsPresent: boolean;
} {
  const mode = (process.env.GST_PROVIDER_MODE || "DEMO").toUpperCase() as GSTEnvironment;
  const adapter = (process.env.GST_PROVIDER_ADAPTER || "MANUAL").toUpperCase();
  const credentialsPresent = Boolean(
    process.env.GST_GSP_CLIENT_ID && process.env.GST_GSP_CLIENT_SECRET
  );

  if (adapter === "GSP" && credentialsPresent) {
    return {
      provider: new GSPGSTProvider(mode),
      configuredEnv: mode,
      adapterType: "GSP",
      credentialsPresent,
    };
  }
  if (adapter === "DIRECT" && credentialsPresent) {
    return {
      provider: new DirectGSTProvider(mode),
      configuredEnv: mode,
      adapterType: "DIRECT",
      credentialsPresent,
    };
  }

  return {
    provider: new ManualGSTProvider(),
    configuredEnv: "DEMO",
    adapterType: "MANUAL",
    credentialsPresent,
  };
}
