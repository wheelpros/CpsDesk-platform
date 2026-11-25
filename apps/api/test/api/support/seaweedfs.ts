import { GenericContainer, Wait, type StartedTestContainer } from "testcontainers";

export const S3_ACCESS_KEY = "test_access_key";
export const S3_SECRET_KEY = "test_secret_key";

const S3_CONFIG = JSON.stringify({
  identities: [
    {
      name: "test",
      credentials: [{ accessKey: S3_ACCESS_KEY, secretKey: S3_SECRET_KEY }],
      actions: ["Admin", "Read", "Write", "List", "Tagging"],
    },
  ],
});

/** The same S3 store docker-compose runs locally, for tests that check real objects. */
export async function startSeaweedFs(): Promise<{
  container: StartedTestContainer;
  endpoint: string;
}> {
  const container = await new GenericContainer("chrislusf/seaweedfs:latest")
    .withCommand([
      "server",
      "-dir=/data",
      "-s3",
      "-s3.port=8333",
      "-s3.config=/etc/seaweedfs/s3.json",
    ])
    .withCopyContentToContainer([{ content: S3_CONFIG, target: "/etc/seaweedfs/s3.json" }])
    .withExposedPorts(8333)
    .withWaitStrategy(Wait.forListeningPorts())
    .withStartupTimeout(120_000)
    .start();
  return { container, endpoint: `http://${container.getHost()}:${container.getMappedPort(8333)}` };
}
