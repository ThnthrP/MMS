// Create (or reset) a local admin account for development on your own machine.
// Usage (inside Docker):
//   docker exec chevron-backend node scripts/createLocalAdmin.js
//   docker exec chevron-backend node scripts/createLocalAdmin.js --email you@local.test --password "YourPass123"
// Do NOT run this on a production server.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const EMAIL = arg("email", "admin@local.test");
const PASSWORD = arg("password", "Admin@1234");
const ROLE = arg("role", "admin");

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.error("NODE_ENV=production: refusing to run. This script is for local development only.");
    process.exit(1);
  }

  const roles = await prisma.role.findMany();
  console.log(`Roles in database: ${roles.length ? roles.map((r) => r.name).join(", ") : "(none)"}`);

  let role = roles.find((r) => r.name === ROLE);
  if (!role) {
    try {
      role = await prisma.role.create({ data: { name: ROLE } });
      console.log(`Created role "${ROLE}".`);
    } catch (e) {
      console.error(`Could not create role "${ROLE}". Check the Role model in prisma/schema.prisma for other required fields.`);
      console.error(e.message);
      process.exit(1);
    }
  }

  const hash = await bcrypt.hash(PASSWORD, 10);
  const user = await prisma.user.upsert({
    where: { email: EMAIL },
    update: { password: hash, roleId: role.id },
    create: {
      name: "Local Admin",
      firstName: "Local",
      lastName: "Admin",
      email: EMAIL,
      password: hash,
      roleId: role.id,
    },
  });

  console.log("");
  console.log("Local admin ready:");
  console.log(`  Email   : ${user.email}`);
  console.log(`  Password: ${PASSWORD}`);
  console.log(`  Role    : ${role.name}`);
  console.log("Open http://localhost:5175 and log in.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
