<?php

namespace App\Providers;

use App\Models\ReconciliationRequest;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Schema;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Blade;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {

      }
  

    /**
     * Bootstrap any application services.
     */
    public function boot()
    {
        Schema::defaultStringLength(191);
        Paginator::useBootstrapFive();

        // Add custom blade directive for smart number formatting
        Blade::directive('smartNumber', function ($expression) {
          return "<?php echo \App\Helpers\FormatHelper::smartNumber($expression); ?>";
      });

      
      
    }
}
