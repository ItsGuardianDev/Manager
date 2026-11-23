<?php

namespace App\Console\Commands;

use App\Services\InvoiceBuilder;
use Illuminate\Console\Command;

class RunSubscriptionInvoices extends Command
{
    protected $signature = 'invoices:run-subscriptions';

    protected $description = 'Maak (en verstuur) de facturen voor abonnementen die aan de beurt zijn';

    public function handle(InvoiceBuilder $builder): int
    {
        $result = $builder->runSubscriptions();

        $this->info("Aangemaakt: {$result['drafts']}, verstuurd: {$result['sent']}, niet aan de beurt: {$result['skipped']}.");

        return self::SUCCESS;
    }
}
