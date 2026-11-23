<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('project_services', function (Blueprint $table) {
            $table->string('auto_invoice')->default('off')->after('billing_cycle');
        });

        Schema::table('invoice_lines', function (Blueprint $table) {
            $table->date('period_start')->nullable()->after('type');
        });
    }

    public function down(): void
    {
        Schema::table('project_services', function (Blueprint $table) {
            $table->dropColumn('auto_invoice');
        });

        Schema::table('invoice_lines', function (Blueprint $table) {
            $table->dropColumn('period_start');
        });
    }
};
