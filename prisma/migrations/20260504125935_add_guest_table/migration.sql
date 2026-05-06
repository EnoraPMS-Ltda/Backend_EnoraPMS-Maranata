-- CreateTable
CREATE TABLE "Guest" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "social_name" TEXT,
    "nationality_country" TEXT NOT NULL DEFAULT 'BR',
    "gender" TEXT NOT NULL,
    "birth_date" DATE NOT NULL,
    "race" TEXT,
    "disability" TEXT NOT NULL DEFAULT 'NAO',
    "disability_type" TEXT,
    "doc_type" TEXT NOT NULL DEFAULT 'CPF',
    "doc_number" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "residence_country" TEXT NOT NULL DEFAULT 'BR',
    "zip" TEXT,
    "address" TEXT,
    "number" TEXT,
    "complement" TEXT,
    "neighborhood" TEXT,
    "city_ibge" TEXT,
    "city_name" TEXT,
    "state" TEXT,
    "origin_city" TEXT,
    "origin_country" TEXT NOT NULL DEFAULT 'BR',
    "destination_city" TEXT,
    "destination_country" TEXT NOT NULL DEFAULT 'BR',
    "travel_reason" TEXT NOT NULL DEFAULT 'LAZER_FERIAS',
    "transport_mean" TEXT NOT NULL DEFAULT 'AUTOMOVEL',
    "checkin_date" DATE NOT NULL,
    "checkout_date" DATE NOT NULL,
    "room_number" TEXT,
    "guests_count" INTEGER NOT NULL DEFAULT 1,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Guest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Guest_doc_number_key" ON "Guest"("doc_number");

-- CreateIndex
CREATE INDEX "Guest_email_idx" ON "Guest"("email");

-- CreateIndex
CREATE INDEX "Guest_name_idx" ON "Guest"("name");

-- CreateIndex
CREATE INDEX "Guest_created_at_idx" ON "Guest"("created_at");
