using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Medlog.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class LinkMawidAccounts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "mawid_user_id",
                table: "users",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "prescribed_by",
                schema: "public",
                table: "medications",
                type: "text",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_users_mawid_user_id",
                table: "users",
                column: "mawid_user_id",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_users_mawid_user_id",
                table: "users");

            migrationBuilder.DropColumn(
                name: "mawid_user_id",
                table: "users");

            migrationBuilder.DropColumn(
                name: "prescribed_by",
                schema: "public",
                table: "medications");
        }
    }
}
