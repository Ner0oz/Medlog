using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Medlog.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class RemoveMedicationIdFromSchedule : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_user_profiles_users_UserId",
                table: "user_profiles");

            migrationBuilder.DropPrimaryKey(
                name: "PK_users",
                table: "users");

            migrationBuilder.DropPrimaryKey(
                name: "PK_user_profiles",
                table: "user_profiles");

            migrationBuilder.DropIndex(
                name: "IX_user_profiles_Phone",
                table: "user_profiles");

            migrationBuilder.DropPrimaryKey(
                name: "PK_schedules",
                table: "schedules");

            migrationBuilder.DropIndex(
                name: "IX_schedules_subject_id_active",
                table: "schedules");

            migrationBuilder.DropPrimaryKey(
                name: "PK_medications",
                table: "medications");

            migrationBuilder.DropIndex(
                name: "IX_medications_subject_id",
                table: "medications");

            migrationBuilder.DropPrimaryKey(
                name: "PK_doses",
                table: "doses");

            migrationBuilder.DropIndex(
                name: "IX_doses_planned_at",
                table: "doses");

            migrationBuilder.DropIndex(
                name: "IX_doses_subject_id_planned_at",
                table: "doses");

            migrationBuilder.DropColumn(
                name: "medication_id",
                table: "schedules");

            migrationBuilder.EnsureSchema(
                name: "public");

            migrationBuilder.RenameTable(
                name: "schedules",
                newName: "schedules",
                newSchema: "public");

            migrationBuilder.RenameTable(
                name: "medications",
                newName: "medications",
                newSchema: "public");

            migrationBuilder.RenameTable(
                name: "doses",
                newName: "doses",
                newSchema: "public");

            migrationBuilder.RenameIndex(
                name: "IX_users_Email",
                table: "users",
                newName: "ix_users_email");

            migrationBuilder.RenameColumn(
                name: "Phone",
                table: "user_profiles",
                newName: "phone");

            migrationBuilder.RenameColumn(
                name: "Dob",
                table: "user_profiles",
                newName: "dob");

            migrationBuilder.RenameColumn(
                name: "LastName",
                table: "user_profiles",
                newName: "last_name");

            migrationBuilder.RenameColumn(
                name: "FirstName",
                table: "user_profiles",
                newName: "first_name");

            migrationBuilder.RenameColumn(
                name: "UserId",
                table: "user_profiles",
                newName: "user_id");

            migrationBuilder.RenameColumn(
                name: "schedule_id",
                schema: "public",
                table: "doses",
                newName: "schedule_item_id");

            migrationBuilder.AlterColumn<string>(
                name: "password_hash",
                table: "users",
                type: "character varying(256)",
                maxLength: 256,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(255)",
                oldMaxLength: 255);

            migrationBuilder.AlterColumn<string>(
                name: "Email",
                table: "users",
                type: "character varying(256)",
                maxLength: 256,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(255)",
                oldMaxLength: 255);

            migrationBuilder.AlterColumn<DateTimeOffset>(
                name: "updated_at",
                table: "user_profiles",
                type: "timestamptz",
                nullable: false,
                oldClrType: typeof(DateTimeOffset),
                oldType: "timestamp with time zone");

            migrationBuilder.AlterColumn<string>(
                name: "phone",
                table: "user_profiles",
                type: "character varying(24)",
                maxLength: 24,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(32)",
                oldMaxLength: 32,
                oldNullable: true);

            migrationBuilder.AlterColumn<DateTime>(
                name: "dob",
                table: "user_profiles",
                type: "date",
                nullable: true,
                oldClrType: typeof(DateTime),
                oldType: "timestamp with time zone",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "last_name",
                table: "user_profiles",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(120)",
                oldMaxLength: 120,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "first_name",
                table: "user_profiles",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(120)",
                oldMaxLength: 120,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "timezone",
                schema: "public",
                table: "schedules",
                type: "text",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AlterColumn<string>(
                name: "rule_json",
                schema: "public",
                table: "schedules",
                type: "jsonb",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AlterColumn<string>(
                name: "status",
                schema: "public",
                table: "doses",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AddColumn<Guid>(
                name: "schedule_item_id1",
                schema: "public",
                table: "doses",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddPrimaryKey(
                name: "pk_users",
                table: "users",
                column: "Id");

            migrationBuilder.AddPrimaryKey(
                name: "pk_user_profiles",
                table: "user_profiles",
                column: "user_id");

            migrationBuilder.AddPrimaryKey(
                name: "pk_schedules",
                schema: "public",
                table: "schedules",
                column: "id");

            migrationBuilder.AddPrimaryKey(
                name: "pk_medications",
                schema: "public",
                table: "medications",
                column: "id");

            migrationBuilder.AddPrimaryKey(
                name: "pk_doses",
                schema: "public",
                table: "doses",
                column: "id");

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
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    schedule_id1 = table.Column<Guid>(type: "uuid", nullable: true),
                    medication_id1 = table.Column<Guid>(type: "uuid", nullable: true)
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
                        name: "fk_schedule_items_medications_medication_id1",
                        column: x => x.medication_id1,
                        principalSchema: "public",
                        principalTable: "medications",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "fk_schedule_items_schedules_schedule_id",
                        column: x => x.schedule_id,
                        principalSchema: "public",
                        principalTable: "schedules",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_schedule_items_schedules_schedule_id1",
                        column: x => x.schedule_id1,
                        principalSchema: "public",
                        principalTable: "schedules",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "subject_access",
                columns: table => new
                {
                    subject_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    role = table.Column<string>(type: "text", nullable: false),
                    relationship = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_subject_access", x => new { x.subject_id, x.user_id });
                });

            migrationBuilder.CreateIndex(
                name: "ix_schedules_subject_id_active",
                schema: "public",
                table: "schedules",
                columns: new[] { "subject_id", "active" },
                unique: true,
                filter: "\"end_date\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "ix_doses_schedule_item_id",
                schema: "public",
                table: "doses",
                column: "schedule_item_id");

            migrationBuilder.CreateIndex(
                name: "ix_doses_schedule_item_id1",
                schema: "public",
                table: "doses",
                column: "schedule_item_id1");

            migrationBuilder.CreateIndex(
                name: "ix_schedule_items_medication_id",
                schema: "public",
                table: "schedule_items",
                column: "medication_id");

            migrationBuilder.CreateIndex(
                name: "ix_schedule_items_medication_id1",
                schema: "public",
                table: "schedule_items",
                column: "medication_id1");

            migrationBuilder.CreateIndex(
                name: "ix_schedule_items_schedule_id",
                schema: "public",
                table: "schedule_items",
                column: "schedule_id");

            migrationBuilder.CreateIndex(
                name: "ix_schedule_items_schedule_id1",
                schema: "public",
                table: "schedule_items",
                column: "schedule_id1");

            migrationBuilder.CreateIndex(
                name: "subject_access_one_self",
                table: "subject_access",
                column: "subject_id",
                unique: true,
                filter: "relationship = 'self'");

            migrationBuilder.AddForeignKey(
                name: "fk_doses_schedule_items_schedule_item_id",
                schema: "public",
                table: "doses",
                column: "schedule_item_id",
                principalSchema: "public",
                principalTable: "schedule_items",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "fk_doses_schedule_items_schedule_item_id1",
                schema: "public",
                table: "doses",
                column: "schedule_item_id1",
                principalSchema: "public",
                principalTable: "schedule_items",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_user_profiles_users_user_id",
                table: "user_profiles",
                column: "user_id",
                principalTable: "users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_doses_schedule_items_schedule_item_id",
                schema: "public",
                table: "doses");

            migrationBuilder.DropForeignKey(
                name: "fk_doses_schedule_items_schedule_item_id1",
                schema: "public",
                table: "doses");

            migrationBuilder.DropForeignKey(
                name: "fk_user_profiles_users_user_id",
                table: "user_profiles");

            migrationBuilder.DropTable(
                name: "schedule_items",
                schema: "public");

            migrationBuilder.DropTable(
                name: "subject_access");

            migrationBuilder.DropPrimaryKey(
                name: "pk_users",
                table: "users");

            migrationBuilder.DropPrimaryKey(
                name: "pk_user_profiles",
                table: "user_profiles");

            migrationBuilder.DropPrimaryKey(
                name: "pk_schedules",
                schema: "public",
                table: "schedules");

            migrationBuilder.DropIndex(
                name: "ix_schedules_subject_id_active",
                schema: "public",
                table: "schedules");

            migrationBuilder.DropPrimaryKey(
                name: "pk_medications",
                schema: "public",
                table: "medications");

            migrationBuilder.DropPrimaryKey(
                name: "pk_doses",
                schema: "public",
                table: "doses");

            migrationBuilder.DropIndex(
                name: "ix_doses_schedule_item_id",
                schema: "public",
                table: "doses");

            migrationBuilder.DropIndex(
                name: "ix_doses_schedule_item_id1",
                schema: "public",
                table: "doses");

            migrationBuilder.DropColumn(
                name: "schedule_item_id1",
                schema: "public",
                table: "doses");

            migrationBuilder.RenameTable(
                name: "schedules",
                schema: "public",
                newName: "schedules");

            migrationBuilder.RenameTable(
                name: "medications",
                schema: "public",
                newName: "medications");

            migrationBuilder.RenameTable(
                name: "doses",
                schema: "public",
                newName: "doses");

            migrationBuilder.RenameIndex(
                name: "ix_users_email",
                table: "users",
                newName: "IX_users_Email");

            migrationBuilder.RenameColumn(
                name: "phone",
                table: "user_profiles",
                newName: "Phone");

            migrationBuilder.RenameColumn(
                name: "dob",
                table: "user_profiles",
                newName: "Dob");

            migrationBuilder.RenameColumn(
                name: "last_name",
                table: "user_profiles",
                newName: "LastName");

            migrationBuilder.RenameColumn(
                name: "first_name",
                table: "user_profiles",
                newName: "FirstName");

            migrationBuilder.RenameColumn(
                name: "user_id",
                table: "user_profiles",
                newName: "UserId");

            migrationBuilder.RenameColumn(
                name: "schedule_item_id",
                table: "doses",
                newName: "schedule_id");

            migrationBuilder.AlterColumn<string>(
                name: "password_hash",
                table: "users",
                type: "character varying(255)",
                maxLength: 255,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(256)",
                oldMaxLength: 256);

            migrationBuilder.AlterColumn<string>(
                name: "Email",
                table: "users",
                type: "character varying(255)",
                maxLength: 255,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(256)",
                oldMaxLength: 256);

            migrationBuilder.AlterColumn<DateTimeOffset>(
                name: "updated_at",
                table: "user_profiles",
                type: "timestamp with time zone",
                nullable: false,
                oldClrType: typeof(DateTimeOffset),
                oldType: "timestamptz");

            migrationBuilder.AlterColumn<string>(
                name: "Phone",
                table: "user_profiles",
                type: "character varying(32)",
                maxLength: 32,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(24)",
                oldMaxLength: 24,
                oldNullable: true);

            migrationBuilder.AlterColumn<DateTime>(
                name: "Dob",
                table: "user_profiles",
                type: "timestamp with time zone",
                nullable: true,
                oldClrType: typeof(DateTime),
                oldType: "date",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "LastName",
                table: "user_profiles",
                type: "character varying(120)",
                maxLength: 120,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(100)",
                oldMaxLength: 100,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "FirstName",
                table: "user_profiles",
                type: "character varying(120)",
                maxLength: 120,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(100)",
                oldMaxLength: 100,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "timezone",
                table: "schedules",
                type: "text",
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "rule_json",
                table: "schedules",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "jsonb");

            migrationBuilder.AddColumn<Guid>(
                name: "medication_id",
                table: "schedules",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AlterColumn<string>(
                name: "status",
                table: "doses",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(16)",
                oldMaxLength: 16);

            migrationBuilder.AddPrimaryKey(
                name: "PK_users",
                table: "users",
                column: "Id");

            migrationBuilder.AddPrimaryKey(
                name: "PK_user_profiles",
                table: "user_profiles",
                column: "UserId");

            migrationBuilder.AddPrimaryKey(
                name: "PK_schedules",
                table: "schedules",
                column: "id");

            migrationBuilder.AddPrimaryKey(
                name: "PK_medications",
                table: "medications",
                column: "id");

            migrationBuilder.AddPrimaryKey(
                name: "PK_doses",
                table: "doses",
                column: "id");

            migrationBuilder.CreateIndex(
                name: "IX_user_profiles_Phone",
                table: "user_profiles",
                column: "Phone",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_schedules_subject_id_active",
                table: "schedules",
                columns: new[] { "subject_id", "active" });

            migrationBuilder.CreateIndex(
                name: "IX_medications_subject_id",
                table: "medications",
                column: "subject_id");

            migrationBuilder.CreateIndex(
                name: "IX_doses_planned_at",
                table: "doses",
                column: "planned_at");

            migrationBuilder.CreateIndex(
                name: "IX_doses_subject_id_planned_at",
                table: "doses",
                columns: new[] { "subject_id", "planned_at" });

            migrationBuilder.AddForeignKey(
                name: "FK_user_profiles_users_UserId",
                table: "user_profiles",
                column: "UserId",
                principalTable: "users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
