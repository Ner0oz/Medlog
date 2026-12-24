using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Medlog.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class InitialSchema : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "public");

            migrationBuilder.CreateTable(
                name: "users",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Email = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                    password_hash = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_users", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "subjects",
                schema: "public",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    account_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    type = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_subjects", x => x.id);
                    table.ForeignKey(
                        name: "fk_subjects_users_account_user_id",
                        column: x => x.account_user_id,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "user_profiles",
                schema: "public",
                columns: table => new
                {
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    first_name = table.Column<string>(type: "text", nullable: true),
                    last_name = table.Column<string>(type: "text", nullable: true),
                    dob = table.Column<DateOnly>(type: "date", nullable: true),
                    phone = table.Column<string>(type: "text", nullable: true),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    avatar_url = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_user_profiles", x => x.user_id);
                    table.ForeignKey(
                        name: "fk_user_profiles_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "medications",
                schema: "public",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    subject_id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    dosage = table.Column<string>(type: "text", nullable: false),
                    instructions = table.Column<string>(type: "text", nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_medications", x => x.id);
                    table.ForeignKey(
                        name: "fk_medications_subjects_subject_id",
                        column: x => x.subject_id,
                        principalSchema: "public",
                        principalTable: "subjects",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "schedules",
                schema: "public",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    subject_id = table.Column<Guid>(type: "uuid", nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: false),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true),
                    timezone = table.Column<string>(type: "text", nullable: true),
                    active = table.Column<bool>(type: "boolean", nullable: false),
                    rule_json = table.Column<string>(type: "jsonb", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_schedules", x => x.id);
                    table.ForeignKey(
                        name: "fk_schedules_subjects_subject_id",
                        column: x => x.subject_id,
                        principalSchema: "public",
                        principalTable: "subjects",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "subject_access",
                columns: table => new
                {
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    subject_id = table.Column<Guid>(type: "uuid", nullable: false),
                    role = table.Column<string>(type: "text", nullable: false),
                    relationship = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_subject_access", x => new { x.subject_id, x.user_id });
                    table.ForeignKey(
                        name: "fk_subject_access_subjects_subject_id",
                        column: x => x.subject_id,
                        principalSchema: "public",
                        principalTable: "subjects",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_subject_access_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "subject_link_codes",
                schema: "public",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    subject_id = table.Column<Guid>(type: "uuid", nullable: false),
                    code_hash = table.Column<byte[]>(type: "bytea", nullable: false),
                    salt = table.Column<byte[]>(type: "bytea", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    expires_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    consumed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    uses_max = table.Column<int>(type: "integer", nullable: false),
                    uses_count = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_subject_link_codes", x => x.id);
                    table.ForeignKey(
                        name: "fk_subject_link_codes_subjects_subject_id",
                        column: x => x.subject_id,
                        principalSchema: "public",
                        principalTable: "subjects",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "subject_metrics",
                schema: "public",
                columns: table => new
                {
                    subject_id = table.Column<Guid>(type: "uuid", nullable: false),
                    height_cm = table.Column<decimal>(type: "numeric", nullable: true),
                    weight_kg = table.Column<decimal>(type: "numeric", nullable: true),
                    has_diabetes = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    has_high_bp = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_subject_metrics", x => x.subject_id);
                    table.ForeignKey(
                        name: "fk_subject_metrics_subjects_subject_id",
                        column: x => x.subject_id,
                        principalSchema: "public",
                        principalTable: "subjects",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "vitals",
                schema: "public",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    subject_id = table.Column<Guid>(type: "uuid", nullable: false),
                    type = table.Column<string>(type: "text", nullable: false),
                    subtype = table.Column<string>(type: "text", nullable: true),
                    value1 = table.Column<decimal>(type: "numeric", nullable: true),
                    value2 = table.Column<decimal>(type: "numeric", nullable: true),
                    value3 = table.Column<decimal>(type: "numeric", nullable: true),
                    unit = table.Column<string>(type: "text", nullable: true),
                    recorded_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_vitals", x => x.id);
                    table.ForeignKey(
                        name: "fk_vitals_subjects_subject_id",
                        column: x => x.subject_id,
                        principalSchema: "public",
                        principalTable: "subjects",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "schedule_items",
                schema: "public",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    schedule_id = table.Column<Guid>(type: "uuid", nullable: false),
                    medication_id = table.Column<Guid>(type: "uuid", nullable: false),
                    rule_json = table.Column<string>(type: "jsonb", nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: true),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_schedule_items", x => x.id);
                    table.ForeignKey(
                        name: "fk_schedule_items_medications_medication_id",
                        column: x => x.medication_id,
                        principalSchema: "public",
                        principalTable: "medications",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_schedule_items_schedules_schedule_id",
                        column: x => x.schedule_id,
                        principalSchema: "public",
                        principalTable: "schedules",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "doses",
                schema: "public",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    subject_id = table.Column<Guid>(type: "uuid", nullable: false),
                    schedule_item_id = table.Column<Guid>(type: "uuid", nullable: false),
                    planned_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    status = table.Column<string>(type: "text", maxLength: 16, nullable: false),
                    taken_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    note = table.Column<string>(type: "text", nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_doses", x => x.id);
                    table.ForeignKey(
                        name: "fk_doses_schedule_items_schedule_item_id",
                        column: x => x.schedule_item_id,
                        principalSchema: "public",
                        principalTable: "schedule_items",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_doses_subjects_subject_id",
                        column: x => x.subject_id,
                        principalSchema: "public",
                        principalTable: "subjects",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_doses_schedule_item_id",
                schema: "public",
                table: "doses",
                column: "schedule_item_id");

            migrationBuilder.CreateIndex(
                name: "ix_doses_subject_id_planned_at",
                schema: "public",
                table: "doses",
                columns: new[] { "subject_id", "planned_at" });

            migrationBuilder.CreateIndex(
                name: "ix_medications_subject_id",
                schema: "public",
                table: "medications",
                column: "subject_id");

            migrationBuilder.CreateIndex(
                name: "ix_schedule_items_medication_id",
                schema: "public",
                table: "schedule_items",
                column: "medication_id");

            migrationBuilder.CreateIndex(
                name: "ix_schedule_items_schedule_id",
                schema: "public",
                table: "schedule_items",
                column: "schedule_id");

            migrationBuilder.CreateIndex(
                name: "ix_schedules_subject_id_active",
                schema: "public",
                table: "schedules",
                columns: new[] { "subject_id", "active" },
                unique: true,
                filter: "\"end_date\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "ix_subject_access_user_id",
                table: "subject_access",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "subject_access_one_self",
                table: "subject_access",
                column: "subject_id",
                unique: true,
                filter: "relationship = 'self'");

            migrationBuilder.CreateIndex(
                name: "ix_subject_link_codes_code_hash",
                schema: "public",
                table: "subject_link_codes",
                column: "code_hash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_subject_link_codes_subject_id",
                schema: "public",
                table: "subject_link_codes",
                column: "subject_id");

            migrationBuilder.CreateIndex(
                name: "ix_subjects_account_user_id",
                schema: "public",
                table: "subjects",
                column: "account_user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_users_email",
                table: "users",
                column: "Email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_vitals_subject_id",
                schema: "public",
                table: "vitals",
                column: "subject_id");

            // The interaction checker reads these with plain SQL. The definitions match tools/InteractionIngest.
            migrationBuilder.Sql("""
                create type interaction_severity as enum ('high', 'moderate', 'low', 'unknown');

                create table public.drugs (
                  drugbank_id text primary key,
                  name        text not null
                );

                create table public.drug_names (
                  drugbank_id text not null references public.drugs(drugbank_id) on delete cascade,
                  name_norm   text not null,
                  unique (drugbank_id, name_norm)
                );
                create index ix_drug_names_name_norm on public.drug_names(name_norm);

                create table public.interactions (
                  a_id      text not null references public.drugs(drugbank_id) on delete cascade,
                  b_id      text not null references public.drugs(drugbank_id) on delete cascade,
                  severity  interaction_severity not null default 'unknown',
                  summary   text,
                  mechanism text,
                  primary key (a_id, b_id),
                  check (a_id < b_id)
                );
                create index ix_interactions_a on public.interactions(a_id);
                create index ix_interactions_b on public.interactions(b_id);

                create table public.interaction_cache (
                  names_hash   text primary key,
                  request_json jsonb not null,
                  result_json  jsonb not null,
                  expires_at   timestamptz
                );
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                drop table public.interaction_cache;
                drop table public.interactions;
                drop table public.drug_names;
                drop table public.drugs;
                drop type interaction_severity;
                """);

            migrationBuilder.DropTable(
                name: "doses",
                schema: "public");

            migrationBuilder.DropTable(
                name: "subject_access");

            migrationBuilder.DropTable(
                name: "subject_link_codes",
                schema: "public");

            migrationBuilder.DropTable(
                name: "subject_metrics",
                schema: "public");

            migrationBuilder.DropTable(
                name: "user_profiles",
                schema: "public");

            migrationBuilder.DropTable(
                name: "vitals",
                schema: "public");

            migrationBuilder.DropTable(
                name: "schedule_items",
                schema: "public");

            migrationBuilder.DropTable(
                name: "medications",
                schema: "public");

            migrationBuilder.DropTable(
                name: "schedules",
                schema: "public");

            migrationBuilder.DropTable(
                name: "subjects",
                schema: "public");

            migrationBuilder.DropTable(
                name: "users");
        }
    }
}
