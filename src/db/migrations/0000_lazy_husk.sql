CREATE TABLE "controllers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"email" varchar(255) NOT NULL,
	"description" text,
	"org_name" text NOT NULL,
	"org_id" text NOT NULL,
	"bucket" text NOT NULL,
	"bucket_id" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "ha_workers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"controller_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"mac_address" "macaddr" NOT NULL,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp (3) DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "ha_workers_controller_id_name_key" UNIQUE("controller_id","name")
);
--> statement-breakpoint
ALTER TABLE "ha_workers" ADD CONSTRAINT "ha_workers_controller_id_controllers_id_fk" FOREIGN KEY ("controller_id") REFERENCES "public"."controllers"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "controllers_name_index" ON "controllers" USING btree ("name");--> statement-breakpoint
CREATE INDEX "ha_workers_name_index" ON "ha_workers" USING btree ("name");