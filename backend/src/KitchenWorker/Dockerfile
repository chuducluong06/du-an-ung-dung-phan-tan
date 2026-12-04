FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY OrderProcessingSystem.sln ./
COPY src/Shared/Shared.csproj src/Shared/
COPY src/KitchenWorker/KitchenWorker.csproj src/KitchenWorker/
RUN dotnet restore src/KitchenWorker/KitchenWorker.csproj

COPY src/Shared/ src/Shared/
COPY src/KitchenWorker/ src/KitchenWorker/
RUN dotnet publish src/KitchenWorker/KitchenWorker.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "KitchenWorker.dll"]
