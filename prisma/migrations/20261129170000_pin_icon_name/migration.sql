-- Gallery icons are now stored by reference and drawn inline, so the anchor
-- column added in the previous migration is no longer needed.
-- AlterTable
ALTER TABLE "Pin" DROP COLUMN "iconAnchor",
ADD COLUMN     "iconName" TEXT;
