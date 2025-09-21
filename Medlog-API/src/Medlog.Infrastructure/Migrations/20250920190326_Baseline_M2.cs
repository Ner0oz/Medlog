using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Medlog.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Baseline_M2 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Baseline only: no schema changes.
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Baseline only: no rollback changes.
        }
    }
}
