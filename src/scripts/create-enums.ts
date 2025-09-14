// scripts/create-enums.ts
import { db } from '@/lib/db';
import { createEnumConstraints } from '@/lib/schema'; // This should work now

async function main() {
  try {
    await createEnumConstraints(db);
    console.log('✅ Enum constraints created successfully');
  } catch (error) {
    console.error('❌ Error creating enum constraints:', error);
  }
}

main();