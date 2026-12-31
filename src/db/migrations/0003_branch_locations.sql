ALTER TABLE "office_networks" ALTER COLUMN "ip_address" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "attendance_events" ADD COLUMN "office_id" uuid;--> statement-breakpoint
ALTER TABLE "attendance_events" ADD COLUMN "distance_metres" integer;--> statement-breakpoint
ALTER TABLE "office_networks" ADD COLUMN "latitude" double precision;--> statement-breakpoint
ALTER TABLE "office_networks" ADD COLUMN "longitude" double precision;--> statement-breakpoint
ALTER TABLE "office_networks" ADD COLUMN "radius_metres" integer;--> statement-breakpoint
ALTER TABLE "attendance_events" ADD CONSTRAINT "attendance_events_office_id_office_networks_id_fk" FOREIGN KEY ("office_id") REFERENCES "public"."office_networks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "office_networks" ADD CONSTRAINT "office_networks_proof" CHECK (num_nonnulls("office_networks"."latitude", "office_networks"."longitude", "office_networks"."radius_metres") = 3 or (num_nonnulls("office_networks"."latitude", "office_networks"."longitude", "office_networks"."radius_metres") = 0 and "office_networks"."ip_address" is not null));