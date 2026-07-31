-- GeoNames location catalog (countries / states / cities)
CREATE TABLE "geo_countries" (
    "id" TEXT NOT NULL,
    "geonameId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "isoCode" CHAR(2) NOT NULL,
    CONSTRAINT "geo_countries_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "geo_countries_geonameId_key" ON "geo_countries"("geonameId");
CREATE UNIQUE INDEX "geo_countries_isoCode_key" ON "geo_countries"("isoCode");
CREATE INDEX "geo_countries_name_idx" ON "geo_countries"("name");

CREATE TABLE "geo_states" (
    "id" TEXT NOT NULL,
    "geonameId" INTEGER,
    "name" TEXT NOT NULL,
    "admin1Code" TEXT NOT NULL,
    "countryId" TEXT NOT NULL,
    CONSTRAINT "geo_states_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "geo_states_geonameId_key" ON "geo_states"("geonameId");
CREATE UNIQUE INDEX "geo_states_countryId_admin1Code_key" ON "geo_states"("countryId", "admin1Code");
CREATE INDEX "geo_states_name_idx" ON "geo_states"("name");

CREATE TABLE "geo_cities" (
    "id" TEXT NOT NULL,
    "geonameId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "asciiName" TEXT NOT NULL,
    "district" TEXT,
    "stateId" TEXT,
    "countryId" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "population" INTEGER NOT NULL DEFAULT 0,
    "featureCode" TEXT,
    "searchName" TEXT NOT NULL,
    CONSTRAINT "geo_cities_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "geo_cities_geonameId_key" ON "geo_cities"("geonameId");
CREATE INDEX "geo_cities_searchName_idx" ON "geo_cities"("searchName");
CREATE INDEX "geo_cities_countryId_searchName_idx" ON "geo_cities"("countryId", "searchName");
CREATE INDEX "geo_cities_population_idx" ON "geo_cities"("population" DESC);
CREATE INDEX "geo_cities_name_idx" ON "geo_cities"("name");

ALTER TABLE "geo_states" ADD CONSTRAINT "geo_states_countryId_fkey"
  FOREIGN KEY ("countryId") REFERENCES "geo_countries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "geo_cities" ADD CONSTRAINT "geo_cities_stateId_fkey"
  FOREIGN KEY ("stateId") REFERENCES "geo_states"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "geo_cities" ADD CONSTRAINT "geo_cities_countryId_fkey"
  FOREIGN KEY ("countryId") REFERENCES "geo_countries"("id") ON DELETE CASCADE ON UPDATE CASCADE;
