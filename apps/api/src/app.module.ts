import {SellingPricesService} from './finance/selling-prices.service';
import { Module } from '@nestjs/common';
import { AdministrationController } from './administration/administration.controller';
import { AdministrationService } from './administration/administration.service';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { LoginThrottleGuard } from './auth/login-throttle.guard';
import { HealthController } from './health.controller';
import { InventoryController } from './inventory/inventory.controller';
import { InventoryService } from './inventory/inventory.service';
import { OrderAvailabilityService } from './inventory/order-availability.service';
import { MasterDataController } from './master-data/master-data.controller';
import { MasterDataService } from './master-data/master-data.service';
import { OrdersController } from './orders/orders.controller';
import { OrdersService } from './orders/orders.service';
import { OrdersUploadGuard } from './orders/orders-upload.guard';
import { ProductionController } from './production/production.controller';
import { ProductionService } from './production/production.service';
import { FinanceController } from './finance/finance.controller';
import { FinanceService } from './finance/finance.service';
import { MonthlyFinanceService } from './finance/monthly-finance.service';

@Module({
  controllers: [
    AdministrationController,
    HealthController,
    AuthController,
    MasterDataController,
    InventoryController,
    OrdersController,
    ProductionController,
    FinanceController,
  ],
  providers: [AuthService, AdministrationService, LoginThrottleGuard, OrdersUploadGuard, MasterDataService, InventoryService, OrderAvailabilityService, OrdersService, ProductionService, FinanceService,MonthlyFinanceService,SellingPricesService],
})
export class AppModule {}
