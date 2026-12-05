import { Shield, Bell, ShieldBan } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const PrivacySettings = () => (
  <Card className="glass-strong border-border/30">
    <CardHeader>
      <CardTitle className="flex items-center gap-2">
        <Shield className="h-5 w-5 text-primary" />
        Quyền riêng tư & Bảo mật
      </CardTitle>
      <CardDescription>
        Quản lý cài đặt quyền riêng tư và bảo mật của bạn
      </CardDescription>
    </CardHeader>

    <CardContent className="space-y-6 mt-6">
      <div className="space-y-4">
        <Button
          variant="outline"
          className="w-full justify-start glass-light border-border/30 hover:text-warning"
          onClick={() => toast.info("Tính năng sẽ được phát triển trong tương lai")}
        >
          <Shield className="h-4 w-4 mr-2" />
          Đổi mật khẩu
        </Button>

        <Button
          variant="outline"
          className="w-full justify-start glass-light border-border/30 hover:text-info"
          onClick={() => toast.info("Tính năng sẽ được phát triển trong tương lai")}
        >
          <Bell className="h-4 w-4 mr-2" />
          Cài đặt thông báo
        </Button>

        <Button
          variant="outline"
          className="w-full justify-start glass-light border-border/30 hover:text-destructive"
          onClick={() => toast.info("Tính năng sẽ được phát triển trong tương lai")}
        >
          <ShieldBan className="size-4 mr-2" />
          Chặn & Báo cáo
        </Button>
      </div>
    </CardContent>
  </Card>
);

export default PrivacySettings;
